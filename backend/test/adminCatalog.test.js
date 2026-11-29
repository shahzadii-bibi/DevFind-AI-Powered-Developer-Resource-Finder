import assert from 'node:assert/strict';
import test from 'node:test';
import { deleteCategory, parseResourceInput, saveResource } from '../src/admin/catalog.js';

const resource = {
  name: ' Tool ',
  url: 'https://example.com',
  description: ' Example description. ',
  categoryId: '1',
  tags: [' JavaScript ', 'javascript', 'editor'],
};

test('resource validation canonicalizes the URL and removes duplicate tags', () => {
  assert.deepEqual(parseResourceInput(resource), {
    name: 'Tool', url: 'https://example.com/', description: 'Example description.',
    categoryId: 1, tags: ['JavaScript', 'editor'],
  });
  for (const url of ['javascript:void(0)', 'https://user@example.com/', 'not a URL']) {
    assert.throws(() => parseResourceInput({ ...resource, url }), { status: 400 });
  }
  assert.throws(() => parseResourceInput({ ...resource, categoryId: '1.5' }), { status: 400 });
});

test('catalog writes report uniqueness and category membership errors', async () => {
  const database = {
    resource: { create: async () => { throw Object.assign(new Error(), { code: 'P2002' }); } },
    category: { delete: async () => { throw Object.assign(new Error(), { code: 'P2003' }); } },
  };

  await assert.rejects(saveResource(database, resource), { status: 409 });
  await assert.rejects(deleteCategory(database, 1), { status: 409 });
});
