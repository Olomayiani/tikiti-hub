import { adminService } from '../services/admin.service.js';
import { success, paginated } from '../utils/apiResponse.js';
import { ValidationError } from '../utils/errors.js';

export const adminController = {
  getStats: async (req, res, next) => {
    try {
      const stats = await adminService.getGlobalStats();
      success(res, stats, 200, 'Global stats retrieved');
    } catch (error) { next(error); }
  },

  getTenants: async (req, res, next) => {
    try {
      const result = await adminService.getAllTenants(req.query);
      paginated(res, result.tenants, result.pagination, 'Tenants retrieved');
    } catch (error) { next(error); }
  },

  updatePermissions: async (req, res, next) => {
    try {
      const allowedPermissions = ['CREATE_EVENTS', 'EDIT_EVENTS', 'VIEW_ANALYTICS', 'MANAGE_PAYMENTS', 'PUBLISH_EVENTS'];
      if (!Array.isArray(req.body.permissions) || req.body.permissions.some((permission) => !allowedPermissions.includes(permission))) {
        throw new ValidationError('Permissions must be a list of supported permission names');
      }
      const user = await adminService.updatePermissions(req.params.userId, req.body.permissions);
      success(res, user, 200, 'Permissions updated');
    } catch (error) { next(error); }
  },
};
