import { eventsService } from '../services/events.service.js';
import { success, created, paginated } from '../utils/apiResponse.js';

export const eventsController = {
  listPublic: async (req, res, next) => {
    try {
      const result = await eventsService.listPublic(req.query);
      paginated(res, result.events, result.pagination, 'Published events retrieved');
    } catch (error) { next(error); }
  },

  list: async (req, res, next) => {
    try {
      const result = await eventsService.list(req.tenantId, req.query);
      paginated(res, result.events, result.pagination, 'Events retrieved');
    } catch (error) { next(error); }
  },

  getById: async (req, res, next) => {
    try {
      const event = await eventsService.getById(req.tenantId, req.params.id);
      success(res, event, 200, 'Event retrieved');
    } catch (error) { next(error); }
  },

  create: async (req, res, next) => {
    try {
      const event = await eventsService.create(req.tenantId, req.user.id, req.body);
      created(res, event, 'Event created successfully');
    } catch (error) { next(error); }
  },

  update: async (req, res, next) => {
    try {
      const event = await eventsService.update(req.tenantId, req.params.id, req.body);
      success(res, event, 200, 'Event updated successfully');
    } catch (error) { next(error); }
  },

  delete: async (req, res, next) => {
    try {
      await eventsService.delete(req.tenantId, req.params.id);
      success(res, null, 200, 'Event deleted successfully');
    } catch (error) { next(error); }
  },

  publish: async (req, res, next) => {
    try {
      const event = await eventsService.publish(req.tenantId, req.params.id);
      success(res, event, 200, 'Event published successfully');
    } catch (error) { next(error); }
  },
};
