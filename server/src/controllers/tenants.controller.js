import { tenantsService } from '../services/tenants.service.js';
import { success, created } from '../utils/apiResponse.js';

export const tenantsController = {
  create: async (req, res, next) => {
    try {
      const tenant = await tenantsService.create(req.body);
      created(res, tenant, 'Organization created');
    } catch (error) { next(error); }
  },

  getCurrent: async (req, res, next) => {
    try {
      const tenant = await tenantsService.getById(req.tenantId);
      success(res, tenant, 200, 'Organization retrieved');
    } catch (error) { next(error); }
  },

  update: async (req, res, next) => {
    try {
      const tenant = await tenantsService.update(req.tenantId, req.body);
      success(res, tenant, 200, 'Organization updated');
    } catch (error) { next(error); }
  },

  getStats: async (req, res, next) => {
    try {
      const stats = await tenantsService.getStats(req.tenantId);
      success(res, stats, 200, 'Stats retrieved');
    } catch (error) { next(error); }
  },
};
