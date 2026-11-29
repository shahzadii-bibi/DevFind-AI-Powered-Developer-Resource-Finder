import assert from 'node:assert/strict';
import { once } from 'node:events';
import { test } from 'node:test';
import { app } from '../src/app.js';
import { parseCatalogQuery } from '../src/catalog.js';

test('the API health endpoint returns JSON', async (context) => {
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  context.after(() => new Promise((resolve) => server.close(resolve)));

  const response = await fetch('http://127.0.0.1:' + server.address().port + '/api/health');

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { status: 'ok' });
});

test('catalog filters default to the first page and trim the search term', () => {
  assert.deepEqual(parseCatalogQuery({ q: ' PostgreSQL ' }), {
    category: undefined, page: 1, q: 'PostgreSQL', sort: 'name-asc',
  });
});

test('catalog filters reject empty and repeated query values', () => {
  for (const query of [{ q: ' ' }, { q: ['api', 'testing'] }, { page: '0' }, { sort: 'unknown' }]) {
    assert.throws(() => parseCatalogQuery(query), { status: 400 });
  }
});
