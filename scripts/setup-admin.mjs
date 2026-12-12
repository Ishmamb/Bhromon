// Local, explicit recovery for the reserved classroom admin account.
// This is not an HTTP endpoint and registration never grants admin privileges.
import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { randomUUID } from 'node:crypto';
import { initDb, prisma } from '../server/db.js';

const email = 'admin@banglavoyage.com';
const password = process.env.BHROMON_DEMO_ADMIN_PASSWORD;
const reset = process.argv.slice(2).includes('--reset');

try {
  if (!password || password.length < 8) throw Error('Set BHROMON_DEMO_ADMIN_PASSWORD in your local .env file (at least 8 characters).');
  await initDb();
  const existing = await prisma.user.findUnique({ where: { email } });
  if (!existing) {
    await prisma.user.create({ data: {
      id: 'user-' + randomUUID(), email, name: 'BanglaVoyage Admin',
      role: 'ADMIN', passwordHash: bcrypt.hashSync(password, 10), preferredLang: 'en',
      savedDestinationIds: [], savedFoodIds: [], visitedDistrictIds: [],
      visitedCountryCodes: [], passportStamps: [],
      sortOrder: await prisma.user.count(),
    } });
    console.log('Demo administrator created. Sign in with ' + email + ' and the password in .env.');
  } else if (reset) {
    await prisma.user.update({ where: { id: existing.id }, data: {
      role: 'ADMIN', isSuspended: false, passwordHash: bcrypt.hashSync(password, 10),
      sessionVersion: { increment: 1 },
    } });
    console.log('Demo administrator recovered. Existing journey data is preserved; sign in again with the password in .env.');
  } else if (existing.role !== 'ADMIN' || existing.isSuspended || !bcrypt.compareSync(password, existing.passwordHash)) {
    console.log('Existing demo account found (role: ' + existing.role + ', ' + (existing.isSuspended ? 'suspended' : 'active') + ').');
    console.log('No account was changed. If this is your local database, run npm run admin:setup -- --reset to restore the reserved demo admin role and password.');
  } else {
    console.log('Demo administrator is ready. Sign in with ' + email + ' and the password in .env.');
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
