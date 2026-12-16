import jwt from 'jsonwebtoken';
import { AppError } from '../utils/errors.js';
import { prisma } from '../config/db.js';

/**
 * Verify JWT token and attach user to request
 */
export const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }

    const token = authHeader.substring(7);
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      include: { tenant: true },
    });

    if (!user || !user.isActive) {
      throw new AppError('Invalid or inactive user', 401, 'UNAUTHORIZED');
    }

    req.user = user;
    req.tenantId = user.tenantId;
    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return next(new AppError('Invalid token', 401, 'INVALID_TOKEN'));
    }
    if (error.name === 'TokenExpiredError') {
      return next(new AppError('Token expired', 401, 'TOKEN_EXPIRED'));
    }
    next(error);
  }
};

/**
 * Require specific roles
 */
export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required', 401, 'UNAUTHORIZED'));
    }
    if (req.user.role !== 'SUPER_ADMIN' && !roles.includes(req.user.role)) {
      return next(new AppError('Insufficient permissions', 403, 'FORBIDDEN'));
    }
    next();
  };
};

export const requirePermission = (permission) => (req, res, next) => {
  if (!req.user) return next(new AppError('Authentication required', 401, 'UNAUTHORIZED'));
  if (req.user.role === 'SUPER_ADMIN' || req.user.role === 'ADMIN') return next();
  let permissions = Array.isArray(req.user.permissions) ? req.user.permissions : [];
  if (typeof req.user.permissions === 'string') {
    try { permissions = JSON.parse(req.user.permissions); } catch { permissions = []; }
  }
  if (!permissions.includes(permission)) {
    return next(new AppError(`Missing permission: ${permission}`, 403, 'FORBIDDEN'));
  }
  next();
};
