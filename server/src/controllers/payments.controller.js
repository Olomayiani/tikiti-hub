import { paymentsService } from '../services/payments.service.js';
import { success, paginated } from '../utils/apiResponse.js';
import { logger } from '../utils/logger.js';

export const paymentsController = {
  list: async (req, res, next) => {
    try {
      const result = await paymentsService.list(req.tenantId, req.query);
      paginated(res, result.payments, result.pagination, 'Payments retrieved');
    } catch (error) { next(error); }
  },

  initiatePublicMpesa: async (req, res, next) => {
    try {
      const payment = await paymentsService.initiatePublicMpesa(req.body);
      success(res, payment, 201, 'M-Pesa payment request created');
    } catch (error) { next(error); }
  },

  initiatePublicPaybill: async (req, res, next) => {
    try {
      const payment = await paymentsService.initiatePublicPaybill(req.body);
      success(res, payment, 201, 'Paybill instructions created');
    } catch (error) { next(error); }
  },

  initiatePublicCard: async (req, res, next) => {
    try {
      const payment = await paymentsService.initiatePublicCard(req.body);
      success(res, payment, 201, 'Card checkout created');
    } catch (error) { next(error); }
  },

  cardPaymentStatus: async (req, res, next) => {
    try {
      const payment = await paymentsService.getCardPaymentStatus(req.params.transactionRef);
      success(res, payment, 200, 'Card payment status retrieved');
    } catch (error) { next(error); }
  },

  pesapalIpn: async (req, res, next) => {
    const trackingId = req.query.orderTrackingId || req.query.OrderTrackingId;
    const merchantReference = req.query.merchantReference || req.query.OrderMerchantReference;
    try {
      await paymentsService.verifyPesapalPayment(trackingId, merchantReference);
      res.json({
        orderNotificationType: 'IPNCHANGE',
        orderTrackingId: trackingId,
        orderMerchantReference: merchantReference,
        status: 200,
      });
    } catch (error) {
      logger.error('Pesapal IPN processing failed', error.message);
      res.status(500).json({
        orderNotificationType: 'IPNCHANGE',
        orderTrackingId: trackingId,
        orderMerchantReference: merchantReference,
        status: 500,
      });
    }
  },

  confirmPaybill: async (req, res, next) => {
    try {
      const tickets = await paymentsService.confirmPaybillPayment(req.tenantId, req.params.paymentId);
      success(res, tickets, 200, 'Paybill payment confirmed and tickets issued');
    } catch (error) { next(error); }
  },

  initiatePublicBank: async (req, res, next) => {
    try {
      const payment = await paymentsService.initiatePublicBank(req.body);
      success(res, payment, 201, 'Bank transfer payment request created');
    } catch (error) { next(error); }
  },

  mpesaCallback: async (req, res, next) => {
    try {
      await paymentsService.handleMpesaCallback(req.body);
      // M-Pesa expects this exact response
      res.json({ ResultCode: 0, ResultDesc: 'Success' });
    } catch (error) {
      logger.error('M-Pesa callback error', error);
      res.json({ ResultCode: 1, ResultDesc: 'Failed' });
    }
  },
};
