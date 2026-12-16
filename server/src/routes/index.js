import { Router } from 'express';
import authRoutes from './auth.routes.js';
import eventsRoutes from './events.routes.js';
import paymentsRoutes from './payments.routes.js';
import tenantsRoutes from './tenants.routes.js';
import adminRoutes from './admin.routes.js';
import ticketsRoutes from './tickets.routes.js';

const router = Router();

router.use('/auth', authRoutes);
router.use('/events', eventsRoutes);
router.use('/payments', paymentsRoutes);
router.use('/tenants', tenantsRoutes);
router.use('/admin', adminRoutes); // Added admin routes
router.use('/tickets', ticketsRoutes);

export default router;
