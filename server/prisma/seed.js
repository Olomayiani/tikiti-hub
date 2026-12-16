import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const required = [
    'INITIAL_TENANT_NAME',
    'INITIAL_TENANT_SLUG',
    'INITIAL_ADMIN_EMAIL',
    'INITIAL_ADMIN_PASSWORD',
    'INITIAL_ADMIN_FIRST_NAME',
    'INITIAL_ADMIN_LAST_NAME',
  ];
  const missing = required.filter((name) => !process.env[name]?.trim());
  if (missing.length) {
    throw new Error(`Set these environment variables before seeding: ${missing.join(', ')}`);
  }

  const tenant = await prisma.tenant.upsert({
    where: { slug: process.env.INITIAL_TENANT_SLUG },
    update: {},
    create: {
      name: process.env.INITIAL_TENANT_NAME,
      slug: process.env.INITIAL_TENANT_SLUG,
      contactEmail: process.env.INITIAL_ADMIN_EMAIL,
      isActive: true,
    },
  });

  const hashedPassword = await bcrypt.hash(process.env.INITIAL_ADMIN_PASSWORD, 12);
  await prisma.user.upsert({
    where: {
      tenantId_email: { tenantId: tenant.id, email: process.env.INITIAL_ADMIN_EMAIL },
    },
    update: {},
    create: {
      tenantId: tenant.id,
      email: process.env.INITIAL_ADMIN_EMAIL,
      passwordHash: hashedPassword,
      firstName: process.env.INITIAL_ADMIN_FIRST_NAME,
      lastName: process.env.INITIAL_ADMIN_LAST_NAME,
      role: 'SUPER_ADMIN',
      permissions: JSON.stringify(['CREATE_EVENTS', 'EDIT_EVENTS', 'VIEW_ANALYTICS', 'MANAGE_PAYMENTS', 'PUBLISH_EVENTS']),
      isActive: true,
    },
  });

  console.log(`Initial administrator ready for ${process.env.INITIAL_TENANT_NAME}.`);
}

main()
  .catch((e) => {
    console.error('Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
