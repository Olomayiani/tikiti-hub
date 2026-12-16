import { Router } from 'express';
import { adminController } from '../controllers/admin.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';

const router = Router();

// All admin routes require authentication and SUPER_ADMIN role
router.use(authenticate, authorize('SUPER_ADMIN'));

router.get('/stats', adminController.getStats);
router.get('/tenants', adminController.getTenants);
router.patch('/users/:userId/permissions', adminController.updatePermissions);

export default router;
