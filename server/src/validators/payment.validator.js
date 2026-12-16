import Joi from 'joi';

const ticketSelection = Joi.array().items(Joi.object({
  ticketTypeId: Joi.string().valid('regular', 'vip', 'vvip').required(),
  quantity: Joi.number().integer().min(1).max(10).required(),
})).min(1).max(3).unique('ticketTypeId').required();

const publicCheckout = {
  eventId: Joi.string().uuid().required(),
  tickets: ticketSelection,
  buyerName: Joi.string().min(2).max(100).required(),
  buyerEmail: Joi.string().email().required(),
  phoneNumber: Joi.string().pattern(/^(\+?254|0)?[17][0-9]{8}$/).allow('')
    .messages({ 'string.pattern.base': 'Enter a valid Kenyan phone number' }),
};

export const mpesaPaymentSchema = Joi.object({
  ...publicCheckout,
  phoneNumber: Joi.string().pattern(/^(\+?254|0)?[17][0-9]{8}$/).required()
    .messages({ 'string.pattern.base': 'Enter a valid Kenyan phone number' }),
});

export const paybillPaymentSchema = Joi.object(publicCheckout);

export const cardPaymentSchema = Joi.object(publicCheckout);

export const bankPaymentSchema = Joi.object({
  eventId: Joi.string().uuid().required(),
  bankName: Joi.string().required(),
  quantity: Joi.number().integer().min(1).max(10).required(),
  buyerName: Joi.string().min(2).max(100).required(),
  buyerEmail: Joi.string().email().required(),
});
