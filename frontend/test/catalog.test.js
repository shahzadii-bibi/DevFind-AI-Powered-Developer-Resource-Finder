import assert from 'node:assert/strict';
import test from 'node:test';
import { requestCatalog } from '../src/api/catalog.js';

test('loads resources through the same-origin API', async ({ mock }) => {
  const payload = { resources: [], pagination: { page: 1, pageSize: 12, total: 0 } };
  const fetchMock = mock.method(globalThis, 'fetch', async () => Response.json(payload));
  const { signal } = new AbortController();
  const path = '/api/resources?q=python';

  assert.deepEqual(await requestCatalog(path, signal), payload);
  assert.deepEqual(fetchMock.mock.calls[0].arguments, [path, { signal }]);
});

test('uses the API error when the catalog request fails', async ({ mock }) => {
  mock.method(globalThis, 'fetch', async () => Response.json({ error: 'Category not found.' }, { status: 404 }));

  await assert.rejects(requestCatalog('/api/resources?category=unknown'), /Category not found/);
});
