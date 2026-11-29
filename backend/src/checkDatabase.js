import { createDatabaseClient } from './db.js';

if (!process.env.DATABASE_URL) {
  console.error('Set DATABASE_URL for the development database before running this check.');
  process.exitCode = 1;
} else {
  const database = createDatabaseClient();

  try {
    await database.$queryRaw`SELECT 1`;
    console.log('PostgreSQL connection verified.');
  } catch {
    console.error('PostgreSQL connection failed.');
    process.exitCode = 1;
  } finally {
    await database.$disconnect();
  }
}
