import { permissionRepository } from '../repositories/permission.repository.js';
import { sendSuccess } from '../utils/response.js';

export class PermissionController {
  async list(req, res, next) {
    try {
      const permissions = await permissionRepository.listAll();
      return sendSuccess(res, permissions, 200, 'Permission catalogue retrieved successfully');
    } catch (err) {
      next(err);
    }
  }
}

export const permissionController = new PermissionController();
