import { CatalogRequestError } from '../catalog.js';
import { getDatabaseClient } from '../db.js';
import jwt from 'jsonwebtoken';

const cookieName = 'devfind_admin';
const sessionLifetime = 2 * 60 * 60;
const audience = 'devfind-admin';
const issuer = 'devfind';

export function parseLogin(input) {
  const email = typeof input?.email === 'string' ? input.email.trim().toLowerCase() : '';
  const password = input?.password;
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new CatalogRequestError(400, 'Enter a valid email address.');
  }
  if (typeof password !== 'string' || !password.length || Buffer.byteLength(password) > 72) {
    throw new CatalogRequestError(400, 'Enter a valid password.');
  }

  return { email, password };
}

function signingSecret() {
  const secret = process.env.ADMIN_JWT_SECRET;
  if (!secret || Buffer.byteLength(secret) < 32) {
    throw new CatalogRequestError(503, 'Admin sign-in is temporarily unavailable.');
  }
  return secret;
}

function cookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/api/admin',
  };
}

export function setAdminCookie(response, adminId) {
  const value = jwt.sign({}, signingSecret(), {
    algorithm: 'HS256',
    subject: String(adminId),
    expiresIn: sessionLifetime,
    issuer,
    audience,
  });
  response.cookie(cookieName, value, { ...cookieOptions(), maxAge: sessionLifetime * 1000 });
}

export function clearAdminCookie(response) {
  response.clearCookie(cookieName, cookieOptions());
}

export async function findSessionAdmin(request) {
  const prefix = cookieName + '=';
  const token = request.get('Cookie')?.split(';').map((part) => part.trim())
    .find((part) => part.startsWith(prefix))?.slice(prefix.length);
  if (!token) {
    return null;
  }

  const secret = signingSecret();
  let claims;
  try {
    claims = jwt.verify(token, secret, { algorithms: ['HS256'], issuer, audience });
  } catch {
    return null;
  }
  if (typeof claims?.sub !== 'string' || !/^[1-9]\d*$/.test(claims.sub) || Number(claims.sub) > 2_147_483_647) {
    return null;
  }

  return getDatabaseClient().user.findUnique({
    where: { id: Number(claims.sub) },
    select: { id: true },
  });
}

export function isAdminOriginAllowed(origin, host, configuredOrigin, production) {
  let parsed;
  try {
    parsed = new URL(origin);
  } catch {
    return false;
  }
  if (origin !== parsed.origin || !['http:', 'https:'].includes(parsed.protocol)) {
    return false;
  }
  if (configuredOrigin) {
    return origin === configuredOrigin && (!production || parsed.protocol === 'https:');
  }
  return !production && ['localhost', '127.0.0.1', '[::1]'].includes(parsed.hostname) && parsed.host === host;
}
