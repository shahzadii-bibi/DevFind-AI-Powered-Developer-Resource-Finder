import bcrypt from 'bcryptjs';
import { CatalogRequestError } from '../catalog.js';
import { createDatabaseClient } from '../db.js';
import { parseLogin } from './session.js';

let database;
try {
  const { email, password } = parseLogin({ email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD });
  if (password.length < 12) {
    throw new CatalogRequestError(400, 'Choose a password of at least 12 characters.');
  }

  database = createDatabaseClient();
  const passwordHash = await bcrypt.hash(password, 12);
  await database.user.create({ data: { email, passwordHash } });
  console.log('Administrator created.');
} catch (error) {
  if (error instanceof CatalogRequestError) {
    console.error(error.message);
  } else {
    console.error(error.code === 'P2002' ? 'An administrator already uses that email.' : 'Could not create the administrator.');
  }
  process.exitCode = 1;
} finally {
  await database?.$disconnect();
}
