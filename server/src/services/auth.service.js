import bcrypt from 'bcryptjs';
import { prisma } from '../config/db.js';
import { generateToken } from '../utils/jwt.js';
import jwt from 'jsonwebtoken';
import { sendPasswordResetEmail } from './notifications/email.service.js';
import { AppError, ValidationError } from '../utils/errors.js';

export const authService = {
  async requestPasswordReset({ email, tenantSlug, tenantName }) {
    const tenantIdentifier = tenantName || tenantSlug;
    const tenant = await prisma.tenant.findFirst({ where: { OR: [{ slug: tenantIdentifier }, { name: { equals: tenantIdentifier, mode: 'insensitive' } }] }, select: { id: true } });
    const user = tenant ? await prisma.user.findFirst({ where: { tenantId: tenant.id, email, isActive: true } }) : null;
    // Always return the same response so this endpoint cannot reveal registered emails.
    if (user) {
      const token = jwt.sign({ userId: user.id, purpose: 'password-reset' }, process.env.JWT_SECRET, { expiresIn: '30m' });
      const frontendUrl = (process.env.FRONTEND_URL || 'http://localhost:5173').split(',')[0].trim();
      await sendPasswordResetEmail({ to: user.email, name: `${user.firstName} ${user.lastName}`.trim(), resetUrl: `${frontendUrl}/admin/reset-password?token=${encodeURIComponent(token)}` });
    }
    return { message: 'If an active account matches those details, a password reset link has been sent.' };
  },

  async resetPassword({ token, password }) {
    let decoded;
    try { decoded = jwt.verify(token, process.env.JWT_SECRET); } catch { throw new AppError('Reset link is invalid or expired', 400, 'INVALID_RESET_TOKEN'); }
    if (decoded.purpose !== 'password-reset') throw new AppError('Reset link is invalid', 400, 'INVALID_RESET_TOKEN');
    const passwordHash = await bcrypt.hash(password, 12);
    await prisma.user.update({ where: { id: decoded.userId }, data: { passwordHash } });
    return { message: 'Password updated. You can now sign in.' };
  },
  async register({ tenantId, email, password, firstName, lastName, phone }) {
    const existing = await prisma.user.findUnique({
      where: { tenantId_email: { tenantId, email } },
    });
    if (existing) throw new ValidationError('Email already registered in this organization');

    const passwordHash = await bcrypt.hash(password, 12);

    const user = await prisma.user.create({
      data: {
        tenantId,
        email,
        passwordHash,
        firstName,
        lastName,
        phone,
        // Organizers start with the complete operational set; the super admin can narrow it later.
        role: 'ORGANIZER',
        permissions: ['CREATE_EVENTS', 'EDIT_EVENTS', 'VIEW_ANALYTICS', 'MANAGE_PAYMENTS', 'PUBLISH_EVENTS'],
      },
      select: {
        id: true, email: true, firstName: true, lastName: true, role: true,
        tenant: { select: { id: true, name: true, slug: true, currency: true } },
      },
    });
    return { token: generateToken({ userId: user.id, tenantId, role: user.role }), user };
  },

  async login({ email, password, tenantId, tenantSlug, tenantName }) {
    const tenant = tenantId
      ? await prisma.tenant.findUnique({ where: { id: tenantId }, select: { id: true } })
      : await prisma.tenant.findFirst({ where: { OR: [{ slug: tenantSlug || tenantName }, { name: { equals: tenantName || tenantSlug, mode: 'insensitive' } }] }, select: { id: true } });

    if (!tenant) throw new AppError('Organization not found', 404, 'TENANT_NOT_FOUND');

    const user = await prisma.user.findFirst({
      where: { tenantId: tenant.id, email },
      select: {
        id: true, email: true, passwordHash: true, firstName: true, lastName: true,
        role: true, isActive: true,
        tenant: { select: { id: true, name: true, slug: true, currency: true } },
      },
    });

    if (!user) throw new AppError('Invalid credentials', 401, 'INVALID_CREDENTIALS');
    if (!user.isActive) throw new AppError('Account disabled', 403, 'ACCOUNT_DISABLED');

    const isValid = await bcrypt.compare(password, user.passwordHash);
    if (!isValid) throw new AppError('Invalid credentials', 401, 'INVALID_CREDENTIALS');

    prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    }).catch(() => {});

    const token = generateToken({ userId: user.id, tenantId: tenant.id, role: user.role });

    return {
      token,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        tenant: user.tenant,
      },
    };
  },

  async getProfile(userId) {
    return prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true, email: true, firstName: true, lastName: true, phone: true, role: true,
        lastLoginAt: true, createdAt: true,
        tenant: { select: { id: true, name: true, slug: true, currency: true, logo: true } },
      },
    });
  },
};
