import { Op } from 'sequelize';
import { AppError } from '@vyapaar/shared';
import {
  sequelize,
  WorkflowDefinition,
  WorkflowInstance,
  WorkflowTask,
  WorkflowDecision,
  WorkflowHistory
} from '../models/index.js';
import { SYSTEM_WORKFLOWS } from '../constants/system-workflows.js';
import { evaluateCondition, validateConditionTree } from './condition-evaluator.js';
import { WORKFLOW_EVENTS } from '../events/workflow.events.js';
import { recordOutboxEvent } from '../events/workflow.publisher.js';
import { verifyActorAccess } from '../services/access-verifier.service.js';
import { executeDomainAction } from '../services/domain-action.service.js';

export async function ensureSystemWorkflowsForOrg(organizationId) {
  for (const wf of SYSTEM_WORKFLOWS) {
    const existing = await WorkflowDefinition.findOne({
      where: { organizationId, code: wf.code, version: wf.version }
    });
    if (!existing) {
      await WorkflowDefinition.create({
        organizationId,
        code: wf.code,
        name: wf.name,
        description: wf.description,
        domain: wf.domain,
        version: wf.version,
        isSystemWorkflow: true,
        isActive: true,
        triggerEvent: wf.triggerEvent,
        allowSelfApproval: wf.allowSelfApproval,
        steps: wf.steps,
        conditionSchema: {}
      });
    }
  }
}

export async function listDefinitions(organizationId, { domain, activeOnly } = {}) {
  await ensureSystemWorkflowsForOrg(organizationId);
  const where = { organizationId };
  if (domain) where.domain = domain;
  if (activeOnly) where.isActive = true;

  return WorkflowDefinition.findAll({
    where,
    order: [
      ['code', 'ASC'],
      ['version', 'DESC']
    ]
  });
}

export async function createOrVersionDefinition(organizationId, payload, actorUserId) {
  for (const step of payload.steps || []) {
    if (step.condition) validateConditionTree(step.condition);
  }

  const latest = await WorkflowDefinition.findOne({
    where: { organizationId, code: payload.code },
    order: [['version', 'DESC']]
  });

  const nextVersion = latest ? latest.version + 1 : 1;

  if (latest && latest.isActive) {
    await latest.update({ isActive: false });
  }

  return WorkflowDefinition.create({
    organizationId,
    code: payload.code,
    name: payload.name,
    description: payload.description || null,
    domain: payload.domain || 'general',
    version: nextVersion,
    isSystemWorkflow: false,
    isActive: true,
    triggerEvent: payload.triggerEvent || null,
    allowSelfApproval: Boolean(payload.allowSelfApproval),
    steps: payload.steps,
    conditionSchema: payload.conditionSchema || {},
    createdBy: actorUserId
  });
}

export async function getDefinitionById(organizationId, id) {
  const def = await WorkflowDefinition.findOne({ where: { id, organizationId } });
  if (!def) throw new AppError('Workflow definition not found', 404, 'DEFINITION_NOT_FOUND');
  return def;
}

async function advanceInstanceFromStep(instance, startIndex, { actorUserId, authHeader, transaction }) {
  const steps = instance.definitionSnapshot?.steps || [];

  for (let idx = startIndex; idx < steps.length; idx += 1) {
    const step = steps[idx];

    if (step.condition && !evaluateCondition(step.condition, instance.contextPayload)) {
      await WorkflowHistory.create(
        {
          organizationId: instance.organizationId,
          instanceId: instance.id,
          eventType: 'STEP_SKIPPED',
          actorUserId,
          summary: `Step "${step.stepName}" skipped (condition not met)`,
          details: { stepKey: step.stepKey, stepIndex: idx }
        },
        { transaction }
      );
      continue;
    }

    if (step.stepType === 'domain_action') {
      await instance.update({ currentStepIndex: idx }, { transaction });
      try {
        const result = await executeDomainAction({
          actionTarget: step.actionTarget,
          organizationId: instance.organizationId,
          entityId: instance.entityId,
          contextPayload: instance.contextPayload,
          authHeader
        });

        await WorkflowHistory.create(
          {
            organizationId: instance.organizationId,
            instanceId: instance.id,
            eventType: 'DOMAIN_ACTION_EXECUTED',
            actorUserId,
            summary: `Executed domain action "${step.actionTarget}"`,
            details: { stepKey: step.stepKey, result }
          },
          { transaction }
        );
        continue;
      } catch (err) {
        await instance.update(
          { status: 'failed', errorMessage: err.message },
          { transaction }
        );
        await WorkflowHistory.create(
          {
            organizationId: instance.organizationId,
            instanceId: instance.id,
            eventType: 'DOMAIN_ACTION_FAILED',
            actorUserId,
            summary: `Domain action "${step.actionTarget}" failed: ${err.message}`,
            details: { stepKey: step.stepKey, error: err.message }
          },
          { transaction }
        );
        await recordOutboxEvent({
          organizationId: instance.organizationId,
          aggregateId: instance.id,
          eventType: WORKFLOW_EVENTS.INSTANCE_FAILED,
          data: {
            instanceId: instance.id,
            definitionCode: instance.definitionCode,
            entityType: instance.entityType,
            entityId: instance.entityId,
            error: err.message
          },
          transaction
        });
        return instance;
      }
    }

    // Approval or parallel_approval step -> create tasks and pause for human decision
    await instance.update({ currentStepIndex: idx }, { transaction });
    const dueAt = step.slaHours ? new Date(Date.now() + Number(step.slaHours) * 3600 * 1000) : null;

    if (step.stepType === 'parallel_approval' && Array.isArray(step.approvers) && step.approvers.length > 0) {
      for (const approver of step.approvers) {
        const task = await WorkflowTask.create(
          {
            organizationId: instance.organizationId,
            instanceId: instance.id,
            stepIndex: idx,
            stepKey: step.stepKey,
            stepName: step.stepName,
            stepType: 'parallel_approval',
            assignedRole: approver.assignedRole || null,
            assignedUserId: approver.assignedUserId || null,
            requiredPermission: approver.requiredPermission || 'workflows.approve',
            status: 'pending',
            dueAt,
            escalateToRole: step.escalateToRole || null
          },
          { transaction }
        );
        await recordOutboxEvent({
          organizationId: instance.organizationId,
          aggregateId: instance.id,
          eventType: WORKFLOW_EVENTS.TASK_ASSIGNED,
          data: {
            instanceId: instance.id,
            taskId: task.id,
            stepName: step.stepName,
            assignedRole: task.assignedRole,
            assignedUserId: task.assignedUserId,
            dueAt
          },
          transaction
        });
      }
    } else {
      const task = await WorkflowTask.create(
        {
          organizationId: instance.organizationId,
          instanceId: instance.id,
          stepIndex: idx,
          stepKey: step.stepKey,
          stepName: step.stepName,
          stepType: 'approval',
          assignedRole: step.assignedRole || null,
          assignedUserId: step.assignedUserId || null,
          requiredPermission: step.requiredPermission || 'workflows.approve',
          status: 'pending',
          dueAt,
          escalateToRole: step.escalateToRole || null
        },
        { transaction }
      );
      await recordOutboxEvent({
        organizationId: instance.organizationId,
        aggregateId: instance.id,
        eventType: WORKFLOW_EVENTS.TASK_ASSIGNED,
        data: {
          instanceId: instance.id,
          taskId: task.id,
          stepName: step.stepName,
          assignedRole: task.assignedRole,
          assignedUserId: task.assignedUserId,
          dueAt
        },
        transaction
      });
    }

    return instance;
  }

  // All steps finished cleanly
  await instance.update(
    { status: 'completed', completedAt: new Date() },
    { transaction }
  );
  await WorkflowHistory.create(
    {
      organizationId: instance.organizationId,
      instanceId: instance.id,
      eventType: 'INSTANCE_COMPLETED',
      actorUserId,
      summary: `Workflow "${instance.definitionCode}" v${instance.definitionVersion} completed`,
      details: { entityType: instance.entityType, entityId: instance.entityId }
    },
    { transaction }
  );
  await recordOutboxEvent({
    organizationId: instance.organizationId,
    aggregateId: instance.id,
    eventType: WORKFLOW_EVENTS.INSTANCE_COMPLETED,
    data: {
      instanceId: instance.id,
      definitionCode: instance.definitionCode,
      entityType: instance.entityType,
      entityId: instance.entityId
    },
    transaction
  });

  return instance;
}

export async function startWorkflowInstance(
  organizationId,
  { definitionCode, definitionId, entityType, entityId, triggerEvent, contextPayload = {} },
  actorUserId,
  authHeader
) {
  await ensureSystemWorkflowsForOrg(organizationId);

  const where = definitionId
    ? { id: definitionId, organizationId }
    : { organizationId, code: definitionCode, isActive: true };

  const definition = await WorkflowDefinition.findOne({
    where,
    order: [['version', 'DESC']]
  });

  if (!definition) {
    throw new AppError(`Active workflow definition not found: ${definitionCode || definitionId}`, 404, 'DEFINITION_NOT_FOUND');
  }

  return sequelize.transaction(async (transaction) => {
    const instance = await WorkflowInstance.create(
      {
        organizationId,
        definitionId: definition.id,
        definitionCode: definition.code,
        definitionVersion: definition.version,
        definitionSnapshot: {
          code: definition.code,
          name: definition.name,
          version: definition.version,
          allowSelfApproval: definition.allowSelfApproval,
          steps: definition.steps
        },
        entityType,
        entityId: String(entityId),
        triggerEvent: triggerEvent || null,
        status: 'running',
        currentStepIndex: 0,
        contextPayload,
        initiatedBy: actorUserId || null
      },
      { transaction }
    );

    await WorkflowHistory.create(
      {
        organizationId,
        instanceId: instance.id,
        eventType: 'INSTANCE_STARTED',
        actorUserId,
        summary: `Started workflow "${definition.name}" v${definition.version} for ${entityType}:${entityId}`,
        details: { definitionCode: definition.code, definitionVersion: definition.version }
      },
      { transaction }
    );

    await recordOutboxEvent({
      organizationId,
      aggregateId: instance.id,
      eventType: WORKFLOW_EVENTS.INSTANCE_STARTED,
      data: {
        instanceId: instance.id,
        definitionCode: definition.code,
        definitionVersion: definition.version,
        entityType,
        entityId: String(entityId)
      },
      transaction
    });

    await advanceInstanceFromStep(instance, 0, { actorUserId, authHeader, transaction });
    return instance.reload({
      include: [
        { model: WorkflowTask, as: 'tasks' },
        { model: WorkflowDecision, as: 'decisions' },
        { model: WorkflowHistory, as: 'history' }
      ],
      transaction
    });
  });
}

export async function processTaskDecision(
  organizationId,
  taskId,
  { decision, comment, reassignToUserId, reassignToRole },
  actorUser,
  authHeader
) {
  const task = await WorkflowTask.findOne({
    where: { id: taskId, organizationId },
    include: [{ model: WorkflowInstance, as: 'instance' }]
  });
  if (!task || !task.instance) {
    throw new AppError('Workflow task not found', 404, 'TASK_NOT_FOUND');
  }

  const instance = task.instance;
  if (instance.status !== 'running') {
    throw new AppError(`Cannot decide task on workflow in status "${instance.status}"`, 409, 'INVALID_INSTANCE_STATE');
  }
  if (!['pending', 'escalated'].includes(task.status)) {
    throw new AppError(`Task is already in terminal status "${task.status}"`, 409, 'TASK_ALREADY_DECIDED');
  }

  // Dual-control separation of duties check
  const allowSelfApproval = Boolean(instance.definitionSnapshot?.allowSelfApproval);
  if (
    ['approve', 'reject', 'request_changes'].includes(decision) &&
    !allowSelfApproval &&
    instance.initiatedBy &&
    instance.initiatedBy === actorUser.id
  ) {
    throw new AppError(
      'Dual-control policy forbids workflow initiator from approving or deciding their own request',
      403,
      'SELF_APPROVAL_FORBIDDEN'
    );
  }

  // Decision-time permission & membership revalidation
  const requiredPerm = task.requiredPermission || 'workflows.approve';
  const accessCheck = await verifyActorAccess({
    organizationId,
    userId: actorUser.id,
    authHeader,
    requiredPermission: decision === 'reassign' ? 'workflows.reassign' : requiredPerm,
    assignedRole: decision === 'reassign' ? null : task.assignedRole
  });
  if (!accessCheck.allowed) {
    throw new AppError(accessCheck.reason || 'Actor not authorized at decision time', 403, 'DECISION_ACCESS_DENIED');
  }

  return sequelize.transaction(async (transaction) => {
    if (decision === 'reassign') {
      await task.update(
        {
          assignedUserId: reassignToUserId || task.assignedUserId,
          assignedRole: reassignToRole || task.assignedRole
        },
        { transaction }
      );
      await WorkflowDecision.create(
        {
          organizationId,
          instanceId: instance.id,
          taskId: task.id,
          actorUserId: actorUser.id,
          decision: 'reassign',
          comment: comment || null,
          metadata: { reassignToUserId, reassignToRole }
        },
        { transaction }
      );
      await WorkflowHistory.create(
        {
          organizationId,
          instanceId: instance.id,
          eventType: 'TASK_REASSIGNED',
          actorUserId: actorUser.id,
          summary: `Task "${task.stepName}" reassigned`,
          details: { taskId: task.id, reassignToUserId, reassignToRole }
        },
        { transaction }
      );
      return instance.reload({
        include: [
          { model: WorkflowTask, as: 'tasks' },
          { model: WorkflowDecision, as: 'decisions' },
          { model: WorkflowHistory, as: 'history' }
        ],
        transaction
      });
    }

    const mappedStatus =
      decision === 'approve' ? 'approved' : decision === 'reject' ? 'rejected' : 'changes_requested';

    await task.update(
      {
        status: mappedStatus,
        completedAt: new Date(),
        completedBy: actorUser.id
      },
      { transaction }
    );

    await WorkflowDecision.create(
      {
        organizationId,
        instanceId: instance.id,
        taskId: task.id,
        actorUserId: actorUser.id,
        decision,
        comment: comment || null
      },
      { transaction }
    );

    await WorkflowHistory.create(
      {
        organizationId,
        instanceId: instance.id,
        eventType: 'DECISION_RECORDED',
        actorUserId: actorUser.id,
        summary: `Step "${task.stepName}" marked ${mappedStatus}`,
        details: { taskId: task.id, decision, comment }
      },
      { transaction }
    );

    await recordOutboxEvent({
      organizationId,
      aggregateId: instance.id,
      eventType: WORKFLOW_EVENTS.DECISION_RECORDED,
      data: { instanceId: instance.id, taskId: task.id, decision, actorUserId: actorUser.id },
      transaction
    });

    if (decision === 'reject' || decision === 'request_changes') {
      const nextStatus = decision === 'reject' ? 'rejected' : 'changes_requested';
      // Cancel any sibling pending tasks in the same step
      await WorkflowTask.update(
        { status: 'cancelled', completedAt: new Date() },
        {
          where: {
            instanceId: instance.id,
            status: { [Op.in]: ['pending', 'escalated'] },
            id: { [Op.ne]: task.id }
          },
          transaction
        }
      );
      await instance.update({ status: nextStatus, completedAt: new Date() }, { transaction });
      return instance.reload({
        include: [
          { model: WorkflowTask, as: 'tasks' },
          { model: WorkflowDecision, as: 'decisions' },
          { model: WorkflowHistory, as: 'history' }
        ],
        transaction
      });
    }

    // Check if current step is parallel_approval and whether requiredApprovals are met
    const stepDef = instance.definitionSnapshot?.steps?.[task.stepIndex];
    if (stepDef?.stepType === 'parallel_approval') {
      const stepTasks = await WorkflowTask.findAll({
        where: { instanceId: instance.id, stepIndex: task.stepIndex },
        transaction
      });
      const approvedCount = stepTasks.filter((t) => t.status === 'approved').length;
      const required = Number(stepDef.requiredApprovals || stepTasks.length);
      if (approvedCount < required) {
        return instance.reload({
          include: [
            { model: WorkflowTask, as: 'tasks' },
            { model: WorkflowDecision, as: 'decisions' },
            { model: WorkflowHistory, as: 'history' }
          ],
          transaction
        });
      }
      // Cancel remaining unapproved sibling tasks once quorum reached
      await WorkflowTask.update(
        { status: 'skipped', completedAt: new Date() },
        {
          where: {
            instanceId: instance.id,
            stepIndex: task.stepIndex,
            status: { [Op.in]: ['pending', 'escalated'] }
          },
          transaction
        }
      );
    }

    await advanceInstanceFromStep(instance, task.stepIndex + 1, {
      actorUserId: actorUser.id,
      authHeader,
      transaction
    });

    return instance.reload({
      include: [
        { model: WorkflowTask, as: 'tasks' },
        { model: WorkflowDecision, as: 'decisions' },
        { model: WorkflowHistory, as: 'history' }
      ],
      transaction
    });
  });
}

export async function processOverdueTasks(organizationId) {
  const now = new Date();
  const overdueTasks = await WorkflowTask.findAll({
    where: {
      organizationId,
      status: 'pending',
      dueAt: { [Op.lt]: now }
    }
  });

  const escalated = [];
  for (const task of overdueTasks) {
    await sequelize.transaction(async (transaction) => {
      await task.update(
        {
          status: 'escalated',
          escalatedAt: now,
          assignedRole: task.escalateToRole || task.assignedRole
        },
        { transaction }
      );
      await WorkflowHistory.create(
        {
          organizationId,
          instanceId: task.instanceId,
          eventType: 'TASK_ESCALATED',
          summary: `Task "${task.stepName}" exceeded SLA and was escalated to ${task.escalateToRole || task.assignedRole}`,
          details: { taskId: task.id, dueAt: task.dueAt }
        },
        { transaction }
      );
      await recordOutboxEvent({
        organizationId,
        aggregateId: task.instanceId,
        eventType: WORKFLOW_EVENTS.TASK_ESCALATED,
        data: {
          instanceId: task.instanceId,
          taskId: task.id,
          stepName: task.stepName,
          escalateToRole: task.escalateToRole || task.assignedRole
        },
        transaction
      });
    });
    escalated.push(task);
  }
  return escalated;
}

export async function cancelInstance(organizationId, instanceId, actorUserId, reason) {
  const instance = await WorkflowInstance.findOne({ where: { id: instanceId, organizationId } });
  if (!instance) throw new AppError('Workflow instance not found', 404, 'INSTANCE_NOT_FOUND');
  if (instance.status !== 'running') {
    throw new AppError(`Cannot cancel workflow in status "${instance.status}"`, 409, 'INVALID_INSTANCE_STATE');
  }

  return sequelize.transaction(async (transaction) => {
    await WorkflowTask.update(
      { status: 'cancelled', completedAt: new Date() },
      {
        where: { instanceId: instance.id, status: { [Op.in]: ['pending', 'escalated'] } },
        transaction
      }
    );
    await instance.update({ status: 'cancelled', completedAt: new Date() }, { transaction });
    await WorkflowHistory.create(
      {
        organizationId,
        instanceId: instance.id,
        eventType: 'INSTANCE_CANCELLED',
        actorUserId,
        summary: `Workflow cancelled: ${reason || 'Cancelled by authorized user'}`,
        details: { reason }
      },
      { transaction }
    );
    await recordOutboxEvent({
      organizationId,
      aggregateId: instance.id,
      eventType: WORKFLOW_EVENTS.INSTANCE_CANCELLED,
      data: { instanceId: instance.id, reason },
      transaction
    });
    return instance;
  });
}

export async function getWorkflowSummary(organizationId) {
  const [instances, tasks] = await Promise.all([
    WorkflowInstance.findAll({ where: { organizationId } }),
    WorkflowTask.findAll({ where: { organizationId } })
  ]);

  const now = new Date();
  return {
    totalInstances: instances.length,
    runningInstances: instances.filter((i) => i.status === 'running').length,
    completedInstances: instances.filter((i) => i.status === 'completed').length,
    rejectedInstances: instances.filter((i) => i.status === 'rejected').length,
    failedInstances: instances.filter((i) => i.status === 'failed').length,
    pendingTasks: tasks.filter((t) => t.status === 'pending' || t.status === 'escalated').length,
    overdueTasks: tasks.filter(
      (t) => ['pending', 'escalated'].includes(t.status) && t.dueAt && new Date(t.dueAt) < now
    ).length
  };
}
