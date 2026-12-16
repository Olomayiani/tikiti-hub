import { Router } from 'express';
import { authController } from '../controllers/auth.controller.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { registerSchema, loginSchema, passwordResetRequestSchema, passwordResetSchema } from '../validators/auth.validator.js';

const router = Router();

router.post('/register', validate(registerSchema), authController.register);
router.post('/login', validate(loginSchema), authController.login);
router.post('/password-reset/request', validate(passwordResetRequestSchema), authController.requestPasswordReset);
router.post('/password-reset/confirm', validate(passwordResetSchema), authController.resetPassword);
router.get('/profile', authenticate, authController.getProfile);

export default router;
