import { Router } from 'express';
import { eventsController } from '../controllers/events.controller.js';
import { authenticate, authorize, requirePermission } from '../middleware/auth.js';
import { ensureTenant } from '../middleware/tenant.js';
import { validate } from '../middleware/validate.js';
import { createEventSchema, updateEventSchema } from '../validators/event.validator.js';

const router = Router();

// Public event discovery is used by the customer facing website.
router.get('/public', eventsController.listPublic);

router.use(authenticate, ensureTenant);

router.get('/', eventsController.list);
router.get('/:id', eventsController.getById);
router.post('/', authorize('ADMIN', 'ORGANIZER'), requirePermission('CREATE_EVENTS'), validate(createEventSchema), eventsController.create);
router.put('/:id', authorize('ADMIN', 'ORGANIZER'), requirePermission('EDIT_EVENTS'), validate(updateEventSchema), eventsController.update);
router.delete('/:id', authorize('ADMIN'), eventsController.delete);
router.patch('/:id/publish', authorize('ADMIN', 'ORGANIZER'), requirePermission('PUBLISH_EVENTS'), eventsController.publish);

export default router;
