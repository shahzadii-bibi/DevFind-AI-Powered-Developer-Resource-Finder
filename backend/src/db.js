import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from './generated/prisma/client.ts';

let database;

export function createDatabaseClient() {
  const connectionString = process.env.DATABASE_URL;

  if (!connectionString) {
    throw new Error('DATABASE_URL is required.');
  }

  return new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
}

export function getDatabaseClient() {
  database ??= createDatabaseClient();
  return database;
}
