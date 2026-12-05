import assert from 'node:assert/strict';
import { once } from 'node:events';
import { test } from 'node:test';
import { app } from '../src/app.js';
import { parseChatRequest, runChat } from '../src/chat/chat.js';

function setKey(context, name, value) {
  const original = process.env[name];
  process.env[name] = value;
  context.after(() => {
    if (original === undefined) {
      delete process.env[name];
    } else {
      process.env[name] = original;
    }
  });
}

test('web search validates input, limits requests and only returns safe provider links', async (context) => {
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  context.after(() => new Promise((resolve) => server.close(resolve)));
  const url = 'http://127.0.0.1:' + server.address().port + '/api/chat/web-search';
  const localFetch = globalThis.fetch;
  const post = (query) => localFetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query }),
  });

  setKey(context, 'TAVILY_API_KEY', '');
  assert.equal((await post('   ')).status, 400);
  assert.equal((await post('a'.repeat(501))).status, 400);
  assert.equal((await post('browser debugger')).status, 503);

  process.env.TAVILY_API_KEY = 'test-key';
  let providerStatus = 200;
  context.mock.method(globalThis, 'fetch', async (target, options) => {
    assert.equal(target, 'https://api.tavily.com/search');
    assert.equal(options.headers.Authorization, 'Bearer test-key');
    const body = JSON.parse(options.body);
    assert.equal(body.query, 'browser debugger');
    assert.equal(body.search_depth, 'basic');
    assert.equal(body.auto_parameters, false);
    assert.equal(body.max_results, 5);
    return Response.json({
      results: [
        {
          title: 'Zig Playground Online | Run Zig',
          url: 'https://example.com/debugger#intro',
          content: 'Zig 0.16· no installation required # Zig Playground Online Free Zig playground and online compiler. ' +
            'Write, compile, and run Zig code in your browser. Open the Zig playground ## Review this application',
        },
        { title: 'Zig Playground', url: 'https://example.com/code', content: 'Zig Playground ; debug · print("Hello, {s}!");' },
        { title: 'Duplicate', url: 'https://example.com/debugger#faq' },
        { title: 'Unsafe', url: 'javascript:alert(1)' },
        { title: 'Credentials', url: 'https://name:pass@example.com/' },
        null,
      ],
    }, { status: providerStatus });
  });

  const response = await post(' browser debugger ');
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.deepEqual(await response.json(), {
    results: [
      {
        title: 'Zig Playground Online | Run Zig',
        url: 'https://example.com/debugger',
        domain: 'example.com',
        snippet: 'Free Zig playground and online compiler. Write, compile, and run Zig code in your browser.',
      },
      { title: 'Zig Playground', url: 'https://example.com/code', domain: 'example.com', snippet: '' },
    ],
  });
  providerStatus = 432;
  assert.equal((await post('browser debugger')).status, 429);
  providerStatus = 500;
  assert.equal((await post('browser debugger')).status, 503);
  const limited = await post('browser debugger');
  assert.equal(limited.status, 429);
  assert.ok(limited.headers.has('retry-after'));
});

test('chat offers a web search for a catalog miss when enabled', async (context) => {
  setKey(context, 'GROQ_API_KEY', 'test-key');
  setKey(context, 'TAVILY_API_KEY', 'test-key');
  let action = 'recommend';
  context.mock.method(globalThis, 'fetch', async (target) => {
    assert.equal(target, 'https://api.groq.com/openai/v1/chat/completions');
    return Response.json({ choices: [{ message: { content: JSON.stringify({
      action, keywords: ['sample'], categorySlugs: [], requiredTerms: [], ids: [], unknownReference: false,
    }) } }] });
  });
  const database = { category: { findMany: async () => [] }, $queryRaw: async () => [] };
  const input = parseChatRequest({ message: 'Find a sample tool' });
  const result = await runChat(database, input);
  assert.equal(result.webSearchQuery, 'Find a sample tool');
  assert.equal(result.message, 'I found no suitable match in the DevFind catalog.');
  assert.deepEqual(result.resources, []);
  action = 'unsupported';
  assert.equal((await runChat(database, input)).webSearchQuery, undefined);
  action = 'recommend';
  process.env.TAVILY_API_KEY = '';
  assert.equal((await runChat(database, input)).webSearchQuery, undefined);
});
