import express from 'express';
import { CatalogRequestError, getResource, listCategories, listResources, parseCatalogQuery } from './catalog.js';
import { getDatabaseClient } from './db.js';
import { parseChatRequest, runChat } from './chat/chat.js';
import { parseWebSearchQuery, searchWeb } from './chat/webSearch.js';
import { createRequestLimiter } from './rateLimit.js';
import { adminRouter } from './admin/routes.js';

export const app = express();

app.disable('x-powered-by');

const limitChatRequests = createRequestLimiter({ maxRequests: 12, message: 'Too many chat requests. Try again shortly.' });

app.get('/api/health', (_request, response) => {
  response.json({ status: 'ok' });
});

app.get('/api/categories', async (_request, response) => {
  response.json({ categories: await listCategories(getDatabaseClient()) });
});

app.get('/api/resources', async (request, response) => {
  const query = parseCatalogQuery(request.query);
  response.json(await listResources(getDatabaseClient(), query));
});

app.get('/api/resources/:id', async (request, response) => {
  response.json({ resource: await getResource(getDatabaseClient(), request.params.id) });
});

app.post('/api/chat', limitChatRequests, express.json({ limit: '16kb' }), async (request, response) => {
  response.set('Cache-Control', 'no-store');
  const input = parseChatRequest(request.body);
  response.json(await runChat(getDatabaseClient(), input));
});

const limitWebSearch = createRequestLimiter({
  maxRequests: 6,
  message: 'Too many web searches. Try again shortly.',
});

app.post('/api/chat/web-search', limitWebSearch, express.json({ limit: '4kb' }), async (request, response) => {
  response.set('Cache-Control', 'no-store');
  const query = parseWebSearchQuery(request.body);
  response.json({ results: await searchWeb(query) });
});

app.use('/api/admin', adminRouter);

app.use('/api', (_request, response) => {
  response.status(404).json({ error: 'API route not found.' });
});

app.use('/api', (error, _request, response, next) => {
  if (response.headersSent) {
    return next(error);
  }
  if (error instanceof CatalogRequestError) {
    return response.status(error.status).json({ error: error.message });
  }

  if (error.type === 'entity.parse.failed' || error.type === 'entity.too.large') {
    return response.status(error.status).json({ error: 'The request body is invalid.' });
  }

  const code = error.code ?? error.name;
  if (typeof code === 'string' && /^[A-Za-z0-9_]{2,32}$/.test(code)) {
    console.error('DevFind API request failed (%s).', code);
  } else {
    console.error('DevFind API request failed.');
  }
  return response.status(503).json({ error: 'The resource directory is temporarily unavailable.' });
});
