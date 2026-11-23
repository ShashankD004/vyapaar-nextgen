import { Op } from 'sequelize';
import { CollectionTask } from '../models/index.js';

export class TaskRepository {
  static async createTask(taskData, options = {}) {
    return CollectionTask.create(taskData, options);
  }

  static async findById(id, organizationId, options = {}) {
    return CollectionTask.findOne({
      where: { id, organization_id: organizationId },
      ...options
    });
  }

  static async findByIdempotencyKey(organizationId, idempotencyKey, options = {}) {
    if (!idempotencyKey) return null;
    return CollectionTask.findOne({
      where: { organization_id: organizationId, idempotency_key: idempotencyKey },
      ...options
    });
  }

  static async listTasks(organizationId, filters = {}, pagination = {}) {
    const where = { organization_id: organizationId };

    if (filters.caseId) where.collection_case_id = filters.caseId;
    if (filters.customerId) where.customer_id = filters.customerId;
    if (filters.assignedTo) where.assigned_to = filters.assignedTo;
    if (filters.status) where.task_status = filters.status;
    if (filters.priority) where.priority = filters.priority;
    if (filters.taskType) where.task_type = filters.taskType;

    const now = new Date();
    if (filters.overdue) {
      where.task_status = { [Op.in]: ['pending', 'in_progress'] };
      where.due_at = { [Op.lt]: now };
    }
    if (filters.dueToday) {
      const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const endOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
      where.due_at = { [Op.between]: [startOfDay, endOfDay] };
    }

    const page = Math.max(1, parseInt(pagination.page || 1, 10));
    const limit = Math.min(100, Math.max(1, parseInt(pagination.limit || 20, 10)));
    const offset = (page - 1) * limit;

    const { count, rows } = await CollectionTask.findAndCountAll({
      where,
      limit,
      offset,
      order: [['due_at', 'ASC']]
    });

    return {
      tasks: rows,
      pagination: {
        totalItems: count,
        totalPages: Math.ceil(count / limit),
        currentPage: page,
        limit
      }
    };
  }

  static async updateTask(id, organizationId, updateData, options = {}) {
    const task = await this.findById(id, organizationId, options);
    if (!task) return null;
    return task.update(updateData, options);
  }
}
