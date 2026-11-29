import bcrypt from 'bcryptjs';
import { json, Router } from 'express';
import { CatalogRequestError } from '../catalog.js';
import { getDatabaseClient } from '../db.js';
import { createRequestLimiter } from '../rateLimit.js';
import { adminCatalogRouter } from './catalogRoutes.js';
import { clearAdminCookie, findSessionAdmin, isAdminOriginAllowed, parseLogin, setAdminCookie } from './session.js';

export const adminRouter = Router();

const parseJson = json({ limit: '16kb' });
const dummyHash = '$2b$12$' + '.'.repeat(53);
const limitSignIn = createRequestLimiter({ maxRequests: 8, message: 'Too many sign-in attempts. Try again shortly.' });

adminRouter.use((request, response, next) => {
  response.set('Cache-Control', 'no-store');

  if (['GET', 'HEAD'].includes(request.method) || isAdminOriginAllowed(
    request.get('Origin'), request.get('Host'), process.env.ADMIN_ORIGIN, process.env.NODE_ENV === 'production',
  )) {
    return next();
  }
  return next(new CatalogRequestError(403, 'This admin request must come from the DevFind site.'));
});

adminRouter.get('/session', async (request, response) => {
  response.json({ authenticated: !!(await findSessionAdmin(request)) });
});

adminRouter.post('/login', limitSignIn, parseJson, async (request, response) => {
  const { email, password } = parseLogin(request.body);
  const admin = await getDatabaseClient().user.findUnique({ where: { email } });
  const valid = await bcrypt.compare(password, admin?.passwordHash ?? dummyHash);
  if (!admin || !valid) {
    throw new CatalogRequestError(401, 'Invalid email or password.');
  }
  setAdminCookie(response, admin.id);
  response.sendStatus(204);
});

adminRouter.post('/logout', (_request, response) => {
  clearAdminCookie(response);
  response.sendStatus(204);
});

adminRouter.use(async (request, _response, next) => {
  if (!(await findSessionAdmin(request))) {
    throw new CatalogRequestError(401, 'Sign in to manage the catalog.');
  }
  next();
}, parseJson, adminCatalogRouter);
