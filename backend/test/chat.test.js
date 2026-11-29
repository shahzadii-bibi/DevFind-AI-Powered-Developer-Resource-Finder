import assert from 'node:assert/strict';
import { test } from 'node:test';
import { filterRequiredTerms, groundEvidence, parseChatRequest } from '../src/chat/chat.js';

test('chat validates the message length and comparisons from the current chat', () => {
  for (const input of [
    { message: '   ' },
    { message: 'a'.repeat(501) },
    { message: 'a', context: [] },
    { message: 'Compare these.', context: { shownIds: [1] }, selectedIds: [1, 2] },
  ]) {
    assert.throws(() => parseChatRequest(input), { status: 400 });
  }

  assert.equal(parseChatRequest({ message: 'a'.repeat(500) }).message.length, 500);
  assert.deepEqual(parseChatRequest({
    message: 'Compare these.',
    context: { shownIds: [2, 1], recentIds: [1, 3] },
    selectedIds: [2, 1],
  }), {
    message: 'Compare these.',
    context: { topic: '', shownIds: [2, 1], recentIds: [1], keywords: [] },
    selectedIds: [2, 1],
  });
});

test('chat retains the ranked order and omits unsupported model evidence', () => {
  const resources = [
    { id: 1, description: 'Send requests and inspect responses.', tags: ['REST'], url: 'https://example.com/one' },
    { id: 2, description: 'Write HTML in a browser.', tags: ['HTML'], url: 'https://example.com/two' },
    { id: 3, description: 'Test regular expressions.', tags: ['regex'], url: 'https://example.com/three' },
  ];

  assert.deepEqual(groundEvidence(resources, [
    { id: 2, source: 'tag', evidence: 'Supports Python' },
    { id: 3, source: 'description', evidence: 'Test regular expressions.' },
    { id: 999, source: 'tag', evidence: 'REST' },
    { id: 1, source: 'tag', evidence: 'REST', url: 'https://untrusted.example/' },
  ]), [
    { ...resources[0], reason: 'Catalog tag: REST' },
    { ...resources[2], reason: 'Test regular expressions.' },
  ]);
});

test('catalog candidates must support an explicitly required technology', () => {
  const resources = [
    { name: 'Playground', description: 'Run JavaScript.', tags: ['JavaScript'] },
    { name: 'Compiler', description: 'Compile Java and C++.', tags: ['Java', 'C++'] },
  ];

  assert.deepEqual(filterRequiredTerms(resources, ['Java'], 'Run Java online'), [resources[1]]);
  assert.deepEqual(filterRequiredTerms(resources, ['C++'], 'Compile C++ online'), [resources[1]]);
  assert.deepEqual(filterRequiredTerms(resources, ['Blorptanium'], 'Compile Blorptanium online'), []);
  assert.deepEqual(filterRequiredTerms(resources, ['Python'], 'Show compilers'), resources);
});
