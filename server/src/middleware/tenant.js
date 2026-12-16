import { AppError } from '../utils/errors.js';

/**
 * Ensure tenant context is set (via auth middleware or API key)
 */
export const ensureTenant = (req, res, next) => {
  if (!req.tenantId) {
    return next(new AppError('Tenant context missing', 400, 'TENANT_REQUIRED'));
  }
  next();
};

/**
 * Verify resource belongs to current tenant
 */
export const verifyTenantOwnership = (resource) => {
  return (req, res, next) => {
    if (resource && resource.tenantId !== req.tenantId) {
      return next(new AppError('Resource not found', 404, 'NOT_FOUND'));
    }
    next();
  };
};
