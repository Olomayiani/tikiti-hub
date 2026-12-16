import { Router } from 'express';
import { paymentsController } from '../controllers/payments.controller.js';
import { authenticate, requirePermission } from '../middleware/auth.js';
import { ensureTenant } from '../middleware/tenant.js';
import { validate } from '../middleware/validate.js';
import { mpesaPaymentSchema, bankPaymentSchema, paybillPaymentSchema, cardPaymentSchema } from '../validators/payment.validator.js';

const router = Router();

// Public callback (M-Pesa calls this)
router.post('/mpesa/callback', paymentsController.mpesaCallback);
router.get('/card/ipn', paymentsController.pesapalIpn);
router.get('/card/status/:transactionRef', paymentsController.cardPaymentStatus);

// Public ticket checkout; tenant ownership is derived from the published event.
router.post('/mpesa', validate(mpesaPaymentSchema), paymentsController.initiatePublicMpesa);
router.post('/paybill', validate(paybillPaymentSchema), paymentsController.initiatePublicPaybill);
router.post('/card', validate(cardPaymentSchema), paymentsController.initiatePublicCard);
router.post('/bank', validate(bankPaymentSchema), paymentsController.initiatePublicBank);

// Protected routes
router.use(authenticate, ensureTenant);

router.get('/', requirePermission('MANAGE_PAYMENTS'), paymentsController.list);
router.post('/:paymentId/confirm', requirePermission('MANAGE_PAYMENTS'), paymentsController.confirmPaybill);

export default router;
