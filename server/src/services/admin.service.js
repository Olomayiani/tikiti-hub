import { prisma } from '../config/db.js';
import { NotFoundError } from '../utils/errors.js';
import { parsePagination } from '../utils/pagination.js';
import { cacheService } from './cache.service.js';

export const adminService = {
  async getGlobalStats() {
    const cached = await cacheService.get('admin:global-stats');
    if (cached) return cached;
    const [revenue, events, users, organizers, tenants, tickets, payments] = await Promise.all([
      prisma.payment.aggregate({ where: { status: 'COMPLETED' }, _sum: { netAmount: true } }),
      prisma.event.count(),
      prisma.user.count(),
      prisma.user.count({ where: { role: 'ORGANIZER' } }),
      prisma.tenant.count(),
      prisma.ticket.aggregate({ where: { status: 'ACTIVE' }, _sum: { quantity: true } }),
      prisma.payment.groupBy({ by: ['status'], _count: { _all: true }, _sum: { amount: true, netAmount: true } }),
    ]);

    const result = {
      totalRevenue: revenue._sum.netAmount || 0,
      totalEvents: events,
      totalUsers: users,
      totalOrganizers: organizers,
      totalTenants: tenants,
      totalTicketsSold: tickets._sum.quantity || 0,
      payments: payments.map(({ status, _count, _sum }) => ({
        status,
        count: _count._all,
        amount: _sum.amount || 0,
        netAmount: _sum.netAmount || 0,
      })),
    };
    await cacheService.set('admin:global-stats', result, 30);
    return result;
  },

  async getAllTenants(query = {}) {
    const { page, limit } = parsePagination(query);
    const [tenants, total] = await Promise.all([
      prisma.tenant.findMany({
        include: {
          _count: { select: { users: true, events: true } },
          users: { select: { id: true, email: true, firstName: true, lastName: true, role: true, permissions: true, isActive: true, createdAt: true } },
        },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.tenant.count(),
    ]);
    return { tenants, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } };
  },

  async updatePermissions(userId, permissions) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundError('User');
    
    const updated = await prisma.user.update({
      where: { id: userId },
      data: { permissions },
      select: { id: true, email: true, firstName: true, lastName: true, role: true, permissions: true },
    });
    await cacheService.clear('admin:');
    return updated;
  },
};
