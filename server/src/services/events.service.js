import { prisma } from '../config/db.js';
import { NotFoundError } from '../utils/errors.js';
import { parsePagination } from '../utils/pagination.js';
import { cacheService } from './cache.service.js';

const slugify = (text) =>
  text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

const toStoredTicketTypes = (ticketTypes) => ticketTypes?.map((ticket) => ({
  ...ticket,
  price: Math.round(ticket.price * 100),
}));

export const eventsService = {
  async listPublic(query = {}) {
    const { page, limit } = parsePagination(query);
    const { category, search } = query;
    const cacheKey = `public-events:${JSON.stringify({ page, limit, category: category || '', search: search || '' })}`;
    const cached = await cacheService.get(cacheKey);
    if (cached) return cached;
    const where = { isPublished: true, status: 'PUBLISHED' };
    if (category) where.category = category.toUpperCase();
    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { city: { contains: search, mode: 'insensitive' } },
        { location: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [events, total] = await Promise.all([
      prisma.event.findMany({
        where,
        select: {
          id: true,
          slug: true,
          title: true,
          description: true,
          category: true,
          date: true,
          endDate: true,
          time: true,
          endTime: true,
          location: true,
          venue: true,
          city: true,
          country: true,
          imageUrl: true,
          ticketPrice: true,
          totalTickets: true,
          ticketTypes: true,
          soldTickets: true,
          status: true,
          isPublished: true,
          organizer: { select: { firstName: true, lastName: true } },
        },
        orderBy: { date: 'asc' },
        skip: (page - 1) * limit,
        take: Math.min(Number(limit), 100),
      }),
      prisma.event.count({ where }),
    ]);

    const result = { events, pagination: { page: Number(page), limit: Number(limit), total, totalPages: Math.ceil(total / limit) } };
    await cacheService.set(cacheKey, result, 45);
    return result;
  },

  async list(tenantId, query = {}) {
    const { page, limit } = parsePagination(query);
    const { category, status, search } = query;
    const where = { tenantId };
    if (category) where.category = category.toUpperCase();
    if (status) where.status = status.toUpperCase();
    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { city: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [events, total] = await Promise.all([
      prisma.event.findMany({
        where,
        include: { organizer: { select: { id: true, firstName: true, lastName: true } } },
        orderBy: { date: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.event.count({ where }),
    ]);

    return {
      events,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  },

  async getById(tenantId, eventId) {
    const event = await prisma.event.findFirst({
      where: { id: eventId, tenantId },
      include: { organizer: { select: { id: true, firstName: true, lastName: true, email: true } } },
    });
    if (!event) throw new NotFoundError('Event');
    return event;
  },

  async create(tenantId, organizerId, data) {
    const slug = `${slugify(data.title)}-${Date.now().toString(36)}`;
    const event = await prisma.event.create({
      data: {
        tenantId,
        organizerId,
        slug,
        title: data.title,
        description: data.description,
        category: data.category?.toUpperCase(),
        date: new Date(data.date),
        time: data.time,
        endTime: data.endTime,
        endDate: data.endDate ? new Date(data.endDate) : null,
        location: data.location,
        venue: data.venue,
        city: data.city,
        country: data.country || 'Kenya',
        imageUrl: data.imageUrl,
        ticketPrice: Math.round(data.ticketPrice * 100), // KES to cents
        totalTickets: data.totalTickets,
        ticketTypes: toStoredTicketTypes(data.ticketTypes),
        status: data.status?.toUpperCase() || 'DRAFT',
        isPublished: data.isPublished || false,
      },
      include: { organizer: { select: { firstName: true, lastName: true } } },
    });
    await cacheService.clear('public-events:');
    return event;
  },

  async update(tenantId, eventId, data) {
    const existing = await this.getById(tenantId, eventId);
    const updateData = { ...data };
    if (data.ticketTypes) updateData.ticketTypes = toStoredTicketTypes(data.ticketTypes);
    if (data.title) updateData.slug = `${slugify(data.title)}-${Date.now().toString(36)}`;
    if (data.date) updateData.date = new Date(data.date);
    if (data.endDate) updateData.endDate = new Date(data.endDate);
    if (data.endTime) updateData.endTime = data.endTime;
    if (data.category) updateData.category = data.category.toUpperCase();
    if (data.status) updateData.status = data.status.toUpperCase();
    if (data.ticketPrice !== undefined) updateData.ticketPrice = Math.round(data.ticketPrice * 100);

    const event = await prisma.event.update({
      where: { id: existing.id },
      data: updateData,
    });
    await cacheService.clear('public-events:');
    return event;
  },

  async delete(tenantId, eventId) {
    const existing = await this.getById(tenantId, eventId);
    const event = await prisma.event.delete({ where: { id: existing.id } });
    await cacheService.clear('public-events:');
    return event;
  },

  async publish(tenantId, eventId) {
    const existing = await this.getById(tenantId, eventId);
    const event = await prisma.event.update({
      where: { id: existing.id },
      data: { status: 'PUBLISHED', isPublished: true },
    });
    await cacheService.clear('public-events:');
    return event;
  },
};
