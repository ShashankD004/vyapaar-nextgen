import { sequelize } from '../config/database.js';
import { TaskRepository } from '../repositories/task.repository.js';
import { CaseRepository } from '../repositories/case.repository.js';
import { OutboxEvent } from '../models/OutboxEvent.js';
import { createTaskCreatedEvent, createTaskCompletedEvent } from '../events/collections.events.js';
import { TASK_STATUSES, TASK_TYPES, PRIORITIES, COLLECTION_EVENTS } from '../constants/collections.constants.js';

export class TaskService {
  static async createTask(organizationId, taskData, user = {}, correlationId = null) {
    const {
      caseId,
      customerId,
      invoiceId,
      assignedTo,
      assignedToName,
      taskType = TASK_TYPES.CUSTOMER_FOLLOW_UP,
      taskTitle,
      description,
      priority = PRIORITIES.MEDIUM,
      dueAt
    } = taskData;

    // Validate Case
    const collectionCase = await CaseRepository.findById(caseId, organizationId);
    if (!collectionCase) {
      const err = new Error('Collection case not found');
      err.statusCode = 404;
      err.isOperational = true;
      throw err;
    }

    return sequelize.transaction(async (tx) => {
      const task = await TaskRepository.createTask(
        {
          organization_id: organizationId,
          collection_case_id: caseId,
          customer_id: customerId || collectionCase.customer_id,
          invoice_id: invoiceId || collectionCase.invoice_id,
          assigned_to: assignedTo || collectionCase.assigned_collector_id,
          assigned_to_name: assignedToName || collectionCase.assigned_collector_name,
          task_type: taskType,
          task_title: taskTitle,
          description: description || null,
          priority,
          task_status: TASK_STATUSES.PENDING,
          due_at: new Date(dueAt),
          created_by: user.id || user.sub
        },
        { transaction: tx }
      );

      const event = createTaskCreatedEvent(task, correlationId);
      await OutboxEvent.create(
        {
          topic: 'vyapaar.events.topic',
          routing_key: COLLECTION_EVENTS.TASK_CREATED,
          payload: event,
          status: 'pending'
        },
        { transaction: tx }
      );

      return task;
    });
  }

  static async getTaskById(id, organizationId) {
    const task = await TaskRepository.findById(id, organizationId);
    if (!task) {
      const err = new Error('Task not found');
      err.statusCode = 404;
      err.isOperational = true;
      throw err;
    }
    return task;
  }

  static async listTasks(organizationId, filters = {}, pagination = {}) {
    return TaskRepository.listTasks(organizationId, filters, pagination);
  }

  static async updateTask(id, organizationId, updateData) {
    const task = await this.getTaskById(id, organizationId);
    return task.update(updateData);
  }

  static async completeTask(id, organizationId, user = {}, correlationId = null) {
    const task = await this.getTaskById(id, organizationId);
    if (task.task_status === TASK_STATUSES.COMPLETED) {
      return task;
    }

    return sequelize.transaction(async (tx) => {
      await task.update(
        {
          task_status: TASK_STATUSES.COMPLETED,
          completed_at: new Date(),
          completed_by: user.id || user.sub
        },
        { transaction: tx }
      );

      const event = createTaskCompletedEvent(task, correlationId);
      await OutboxEvent.create(
        {
          topic: 'vyapaar.events.topic',
          routing_key: COLLECTION_EVENTS.TASK_COMPLETED,
          payload: event,
          status: 'pending'
        },
        { transaction: tx }
      );

      return task;
    });
  }

  static async cancelTask(id, organizationId) {
    const task = await this.getTaskById(id, organizationId);
    if (task.task_status === TASK_STATUSES.COMPLETED) {
      const err = new Error('Cannot cancel a completed task');
      err.statusCode = 400;
      err.isOperational = true;
      throw err;
    }
    return task.update({ task_status: TASK_STATUSES.CANCELLED });
  }
}
