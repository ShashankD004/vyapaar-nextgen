import { TaskService } from '../services/task.service.js';

export class TaskController {
  static async createTask(req, res, next) {
    try {
      const task = await TaskService.createTask(
        req.organizationId,
        req.body,
        req.user,
        req.headers['x-correlation-id']
      );
      return res.status(201).json({
        success: true,
        data: task,
        message: 'Task created successfully'
      });
    } catch (err) {
      return next(err);
    }
  }

  static async getTaskById(req, res, next) {
    try {
      const task = await TaskService.getTaskById(req.params.id, req.organizationId);
      return res.status(200).json({
        success: true,
        data: task
      });
    } catch (err) {
      return next(err);
    }
  }

  static async listTasks(req, res, next) {
    try {
      const filters = {
        caseId: req.query.caseId,
        customerId: req.query.customerId,
        assignedTo: req.query.assignedTo,
        status: req.query.status,
        priority: req.query.priority,
        taskType: req.query.taskType,
        overdue: req.query.overdue === 'true',
        dueToday: req.query.dueToday === 'true'
      };
      const pagination = {
        page: req.query.page,
        limit: req.query.limit
      };

      const result = await TaskService.listTasks(req.organizationId, filters, pagination);
      return res.status(200).json({
        success: true,
        data: result.tasks,
        pagination: result.pagination
      });
    } catch (err) {
      return next(err);
    }
  }

  static async updateTask(req, res, next) {
    try {
      const updated = await TaskService.updateTask(req.params.id, req.organizationId, req.body);
      return res.status(200).json({
        success: true,
        data: updated,
        message: 'Task updated successfully'
      });
    } catch (err) {
      return next(err);
    }
  }

  static async completeTask(req, res, next) {
    try {
      const completed = await TaskService.completeTask(
        req.params.id,
        req.organizationId,
        req.user,
        req.headers['x-correlation-id']
      );
      return res.status(200).json({
        success: true,
        data: completed,
        message: 'Task marked as completed'
      });
    } catch (err) {
      return next(err);
    }
  }

  static async cancelTask(req, res, next) {
    try {
      const cancelled = await TaskService.cancelTask(req.params.id, req.organizationId);
      return res.status(200).json({
        success: true,
        data: cancelled,
        message: 'Task cancelled'
      });
    } catch (err) {
      return next(err);
    }
  }
}
