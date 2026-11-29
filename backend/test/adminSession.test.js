import assert from 'node:assert/strict';
import { once } from 'node:events';
import test from 'node:test';
import { app } from '../src/app.js';
import { isAdminOriginAllowed, parseLogin } from '../src/admin/session.js';

test('admin login normalizes email and preserves the original password', () => {
  assert.deepEqual(parseLogin({ email: ' ADMIN@EXAMPLE.COM ', password: ' a long password ' }), {
    email: 'admin@example.com', password: ' a long password ',
  });
  assert.throws(() => parseLogin({ email: 'admin@example.com', password: 'é'.repeat(37) }), { status: 400 });
  assert.throws(() => parseLogin({ email: 'bad address', password: 'long password' }), { status: 400 });
});

test('admin writes use the configured site origin and require HTTPS in production', () => {
  assert.equal(isAdminOriginAllowed('http://127.0.0.1:5173', '127.0.0.1:5173', undefined, false), true);
  assert.equal(isAdminOriginAllowed('http://localhost:5173', 'localhost:9999', undefined, false), false);
  assert.equal(isAdminOriginAllowed('https://example.com', 'backend.example.net', 'https://example.com', true), true);
  assert.equal(isAdminOriginAllowed('http://example.com', 'backend.example.net', 'http://example.com', true), false);
  assert.equal(isAdminOriginAllowed('https://example.com/other', 'backend.example.net', 'https://example.com', true), false);
});

test('the admin API rejects unauthenticated reads and cross-origin writes', async (context) => {
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  context.after(() => new Promise((resolve) => server.close(resolve)));

  const base = 'http://127.0.0.1:' + server.address().port + '/api/admin';
  const session = await fetch(base + '/session');
  assert.deepEqual(await session.json(), { authenticated: false });
  assert.equal(session.headers.get('cache-control'), 'no-store');
  assert.equal((await fetch(base + '/catalog')).status, 401);
  assert.equal((await fetch(base + '/login', {
    method: 'POST', headers: { Origin: 'https://unrelated.example.com' },
  })).status, 403);
});
