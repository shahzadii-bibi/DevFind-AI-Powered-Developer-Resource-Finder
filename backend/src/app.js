import express from 'express';
import { CatalogRequestError, getResource, listCategories, listResources, parseCatalogQuery } from './catalog.js';
import { getDatabaseClient } from './db.js';

export const app = express();

app.disable('x-powered-by');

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

  console.error('Catalog request failed.');
  return response.status(503).json({ error: 'The resource directory is temporarily unavailable.' });
});
