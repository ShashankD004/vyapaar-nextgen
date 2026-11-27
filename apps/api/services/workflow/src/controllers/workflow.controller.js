import { Op } from 'sequelize';
import { AppError } from '@vyapaar/shared';
import {
  WorkflowInstance,
  WorkflowTask,
  WorkflowDecision,
  WorkflowHistory
} from '../models/index.js';
import {
  listDefinitions,
  createOrVersionDefinition,
  getDefinitionById,
  startWorkflowInstance,
  processTaskDecision,
  processOverdueTasks,
  cancelInstance,
  getWorkflowSummary
} from '../engine/workflow-engine.service.js';
import {
  createDefinitionSchema,
  startInstanceSchema,
  taskDecisionSchema
} from '../validators/workflow.validator.js';
import { ok } from '../utils/response.js';

export async function getDefinitions(req, res, next) {
  try {
    const rows = await listDefinitions(req.organizationId, {
      domain: req.query.domain,
      activeOnly: req.query.activeOnly === 'true'
    });
    return ok(res, rows);
  } catch (err) {
    return next(err);
  }
}

export async function getDefinition(req, res, next) {
  try {
    const def = await getDefinitionById(req.organizationId, req.params.id);
    return ok(res, def);
  } catch (err) {
    return next(err);
  }
}

export async function postDefinition(req, res, next) {
  try {
    const parsed = createDefinitionSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError('Validation failed', 400, 'VALIDATION_ERROR', parsed.error.flatten());
    }
    const def = await createOrVersionDefinition(req.organizationId, parsed.data, req.user.id);
    return ok(res, def, 201);
  } catch (err) {
    return next(err);
  }
}

export async function postStartInstance(req, res, next) {
  try {
    const parsed = startInstanceSchema.safeParse(req.body);
    if (!parsed.success || (!parsed.data.definitionCode && !parsed.data.definitionId)) {
      throw new AppError('Invalid workflow start payload', 400, 'VALIDATION_ERROR');
    }
    const instance = await startWorkflowInstance(
      req.organizationId,
      parsed.data,
      req.user.id,
      req.authHeader
    );
    return ok(res, instance, 201);
  } catch (err) {
    return next(err);
  }
}

export async function getInstances(req, res, next) {
  try {
    const where = { organizationId: req.organizationId };
    if (req.query.status) where.status = req.query.status;
    if (req.query.entityType) where.entityType = req.query.entityType;
    const rows = await WorkflowInstance.findAll({
      where,
      include: [{ model: WorkflowTask, as: 'tasks' }],
      order: [['createdAt', 'DESC']],
      limit: Number(req.query.limit || 50)
    });
    return ok(res, rows);
  } catch (err) {
    return next(err);
  }
}

export async function getInstanceById(req, res, next) {
  try {
    const instance = await WorkflowInstance.findOne({
      where: { id: req.params.id, organizationId: req.organizationId },
      include: [
        { model: WorkflowTask, as: 'tasks' },
        { model: WorkflowDecision, as: 'decisions' },
        { model: WorkflowHistory, as: 'history' }
      ]
    });
    if (!instance) throw new AppError('Workflow instance not found', 404, 'INSTANCE_NOT_FOUND');
    return ok(res, instance);
  } catch (err) {
    return next(err);
  }
}

export async function postCancelInstance(req, res, next) {
  try {
    const instance = await cancelInstance(
      req.organizationId,
      req.params.id,
      req.user.id,
      req.body?.reason
    );
    return ok(res, instance);
  } catch (err) {
    return next(err);
  }
}

export async function getMyTasks(req, res, next) {
  try {
    const userRoles = req.user?.roles || [];
    const where = {
      organizationId: req.organizationId,
      status: { [Op.in]: ['pending', 'escalated'] },
      [Op.or]: [
        { assignedUserId: req.user.id },
        ...(userRoles.length > 0 ? [{ assignedRole: { [Op.in]: userRoles } }] : []),
        { assignedUserId: null, assignedRole: null }
      ]
    };
    const tasks = await WorkflowTask.findAll({
      where,
      include: [{ model: WorkflowInstance, as: 'instance' }],
      order: [['createdAt', 'DESC']]
    });
    return ok(res, tasks);
  } catch (err) {
    return next(err);
  }
}

export async function getAllTasks(req, res, next) {
  try {
    const where = { organizationId: req.organizationId };
    if (req.query.status) where.status = req.query.status;
    const tasks = await WorkflowTask.findAll({
      where,
      include: [{ model: WorkflowInstance, as: 'instance' }],
      order: [['createdAt', 'DESC']]
    });
    return ok(res, tasks);
  } catch (err) {
    return next(err);
  }
}

function makeDecisionHandler(decision) {
  return async (req, res, next) => {
    try {
      const parsed = taskDecisionSchema.safeParse(req.body || {});
      if (!parsed.success) {
        throw new AppError('Invalid decision payload', 400, 'VALIDATION_ERROR');
      }
      const instance = await processTaskDecision(
        req.organizationId,
        req.params.id,
        { decision, ...parsed.data },
        req.user,
        req.authHeader
      );
      return ok(res, instance);
    } catch (err) {
      return next(err);
    }
  };
}

export const postApproveTask = makeDecisionHandler('approve');
export const postRejectTask = makeDecisionHandler('reject');
export const postRequestChangesTask = makeDecisionHandler('request_changes');
export const postReassignTask = makeDecisionHandler('reassign');

export async function getSummary(req, res, next) {
  try {
    const summary = await getWorkflowSummary(req.organizationId);
    return ok(res, summary);
  } catch (err) {
    return next(err);
  }
}

export async function getOverdue(req, res, next) {
  try {
    const tasks = await WorkflowTask.findAll({
      where: {
        organizationId: req.organizationId,
        status: { [Op.in]: ['pending', 'escalated'] },
        dueAt: { [Op.lt]: new Date() }
      },
      include: [{ model: WorkflowInstance, as: 'instance' }]
    });
    return ok(res, tasks);
  } catch (err) {
    return next(err);
  }
}

export async function postProcessEscalations(req, res, next) {
  try {
    const escalated = await processOverdueTasks(req.organizationId);
    return ok(res, { escalatedCount: escalated.length, tasks: escalated });
  } catch (err) {
    return next(err);
  }
}

export async function getFailed(req, res, next) {
  try {
    const instances = await WorkflowInstance.findAll({
      where: { organizationId: req.organizationId, status: 'failed' },
      order: [['updatedAt', 'DESC']]
    });
    return ok(res, instances);
  } catch (err) {
    return next(err);
  }
}
