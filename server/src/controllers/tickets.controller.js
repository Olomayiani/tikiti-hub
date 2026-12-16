import { paymentsService } from '../services/payments.service.js';
import { success } from '../utils/apiResponse.js';

export const ticketsController = {
  getBuyers: async (req, res, next) => {
    try {
      const buyers = await paymentsService.getBuyers(req.tenantId, req.params.eventId);
      success(res, buyers, 200, 'Buyers retrieved');
    } catch (error) { next(error); }
  }
};
