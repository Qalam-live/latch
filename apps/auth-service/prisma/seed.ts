import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  // Create a test tenant
  const tenant = await prisma.tenant.upsert({
    where: { slug: 'project1' },
    update: {},
    create: {
      name: 'Project 1',
      slug: 'project1',
    },
  });

  console.log(`Created tenant: ${tenant.name}`);

  // Create a test user (with compound unique key)
  const user = await prisma.user.upsert({
    where: {
      tenantId_phone: {
        tenantId: tenant.id,
        phone: '+970599999999',
      },
    },
    update: {},
    create: {
      tenantId: tenant.id,
      phone: '+970599999999',
      isPhoneVerified: true,
    },
  });

  console.log(`Created user: ${user.phone}`);

  // Optional: create a test session
  const sessionId = 'sess-' + Math.random().toString(36).slice(2, 9);
  const refreshToken = 'rt-' + Math.random().toString(36).slice(2, 16);
  const refreshHash = await Bun.password.hash(refreshToken);

  await prisma.session.create({
    data: {
      id: sessionId,
      userId: user.id,
      tenantId: tenant.id,
      refreshHash,
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
    },
  });

  console.log(`Created session for user`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
