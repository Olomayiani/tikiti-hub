import { Router } from 'express';
import { tenantsController } from '../controllers/tenants.controller.js';
import { authenticate, authorize, requirePermission } from '../middleware/auth.js';
import { ensureTenant } from '../middleware/tenant.js';

const router = Router();

router.post('/', tenantsController.create);
router.get('/current', authenticate, ensureTenant, tenantsController.getCurrent);
router.put('/', authenticate, ensureTenant, authorize('ADMIN', 'SUPER_ADMIN'), tenantsController.update);
router.get('/stats', authenticate, ensureTenant, requirePermission('VIEW_ANALYTICS'), tenantsController.getStats);

export default router;
