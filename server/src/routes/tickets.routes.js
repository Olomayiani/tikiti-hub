import { Router } from 'express';
import { ticketsController } from '../controllers/tickets.controller.js';
import { authenticate, authorize, requirePermission } from '../middleware/auth.js';
import { ensureTenant } from '../middleware/tenant.js';

const router = Router();
router.use(authenticate, ensureTenant);

router.get('/event/:eventId', authorize('ADMIN', 'ORGANIZER'), requirePermission('VIEW_ANALYTICS'), ticketsController.getBuyers);

export default router;
