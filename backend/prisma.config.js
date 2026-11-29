import { loadEnvFile } from 'node:process';
import { defineConfig } from 'prisma/config';

if (!process.env.DIRECT_URL) {
  try {
    loadEnvFile();
  } catch (error) {
    if (error.code !== 'ENOENT') {
      throw error;
    }
  }
}

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  datasource: { url: process.env.DIRECT_URL },
});
