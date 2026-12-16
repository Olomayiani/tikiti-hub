import Joi from 'joi';

export const createEventSchema = Joi.object({
  title: Joi.string().min(3).max(200).required(),
  description: Joi.string().max(5000),
  category: Joi.string().trim().min(1).max(100).required(),
  date: Joi.date().iso().min('now').required(),
  time: Joi.string().pattern(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).required(),
  endTime: Joi.string().pattern(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/),
  endDate: Joi.date().iso(),
  location: Joi.string().max(200).required(),
  venue: Joi.string().max(200),
  city: Joi.string().max(100).required(),
  country: Joi.string().max(100).default('Kenya'),
  imageUrl: Joi.string().max(10_000_000).custom((value, helpers) => {
    if (/^data:image\/(png|jpe?g|webp|gif);base64,[a-z0-9+/=]+$/i.test(value) || /^https?:\/\//i.test(value)) return value;
    return helpers.error('string.uri');
  }),
  ticketPrice: Joi.number().min(0).required(),
  totalTickets: Joi.number().integer().positive().required(),
  ticketTypes: Joi.array().items(Joi.object({
    id: Joi.string().valid('regular', 'vip', 'vvip').required(),
    name: Joi.string().required(),
    description: Joi.string().allow(''),
    price: Joi.number().min(0).required(),
    tickets: Joi.number().integer().positive().required(),
  })),
  status: Joi.string().valid('DRAFT', 'PUBLISHED'),
  isPublished: Joi.boolean(),
});

export const updateEventSchema = createEventSchema.fork(
  ['title', 'category', 'date', 'time', 'location', 'city', 'ticketPrice', 'totalTickets'],
  (field) => field.optional()
);
