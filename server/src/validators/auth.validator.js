import Joi from 'joi';

export const registerSchema = Joi.object({
  tenantId: Joi.string().uuid().required(),
  email: Joi.string().email().required(),
  password: Joi.string().min(8).required(),
  firstName: Joi.string().min(2).max(50).required(),
  lastName: Joi.string().min(2).max(50).required(),
  phone: Joi.string().pattern(/^\+?[0-9]{9,15}$/),
  role: Joi.string().valid('ADMIN', 'ORGANIZER', 'STAFF'),
});

export const loginSchema = Joi.object({
  tenantId: Joi.string().uuid(),
  tenantSlug: Joi.string().trim().lowercase().default(''),
  tenantName: Joi.string().trim().max(200),
  email: Joi.string().email().required(),
  password: Joi.string().required(),
}).or('tenantId', 'tenantSlug', 'tenantName');

export const passwordResetRequestSchema = Joi.object({
  tenantSlug: Joi.string().trim().required(),
  tenantName: Joi.string().trim().max(200),
  email: Joi.string().email().required(),
}).or('tenantSlug', 'tenantName');

export const passwordResetSchema = Joi.object({
  token: Joi.string().required(),
  password: Joi.string().min(8).required(),
});
