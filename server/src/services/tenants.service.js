import { prisma } from '../config/db.js';
import { NotFoundError, ValidationError } from '../utils/errors.js';

const slugify = (text) =>
  text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

export const tenantsService = {
  async create(data) {
    const slug = slugify(data.name);
    const existing = await prisma.tenant.findUnique({ where: { slug } });
    if (existing) throw new ValidationError('Organization name already taken');

    return prisma.tenant.create({
      data: { ...data, slug },
    });
  },

  async getById(tenantId) {
    const tenant = await prisma.tenant.findUnique({ where: { id: tenantId } });
    if (!tenant) throw new NotFoundError('Organization');
    return tenant;
  },

  async update(tenantId, data) {
    return prisma.tenant.update({
      where: { id: tenantId },
      data,
    });
  },

  async getStats(tenantId) {
    const [events, payments, tickets] = await Promise.all([
      prisma.event.count({ where: { tenantId } }),
      prisma.payment.aggregate({
        where: { tenantId, status: 'COMPLETED' },
        _sum: { netAmount: true },
        _count: true,
      }),
      prisma.ticket.count({ where: { tenantId } }),
    ]);

    return {
      totalEvents: events,
      totalTicketsSold: tickets,
      totalRevenue: payments._sum.netAmount || 0,
      totalTransactions: payments._count,
    };
  },
};
