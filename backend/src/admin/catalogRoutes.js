import { Router } from 'express';
import { listResources, parseCatalogQuery } from '../catalog.js';
import { getDatabaseClient } from '../db.js';
import {
  deleteCategory, deleteResource, listAdminCategories, parseAdminId, saveCategory, saveResource,
} from './catalog.js';

export const adminCatalogRouter = Router();

adminCatalogRouter.get('/catalog', async (request, response) => {
  const query = parseCatalogQuery(request.query);
  const database = getDatabaseClient();
  const [categories, catalog] = await Promise.all([
    listAdminCategories(database),
    listResources(database, query),
  ]);
  response.json({ categories, ...catalog });
});

adminCatalogRouter.post('/resources', async (request, response) => {
  const resource = await saveResource(getDatabaseClient(), request.body);
  response.status(201).json({ resource });
});

adminCatalogRouter.patch('/resources/:id', async (request, response) => {
  const id = parseAdminId(request.params.id, 'resource');
  const resource = await saveResource(getDatabaseClient(), request.body, id);
  response.json({ resource });
});

adminCatalogRouter.delete('/resources/:id', async (request, response) => {
  const id = parseAdminId(request.params.id, 'resource');
  await deleteResource(getDatabaseClient(), id);
  response.sendStatus(204);
});

adminCatalogRouter.post('/categories', async (request, response) => {
  const category = await saveCategory(getDatabaseClient(), request.body);
  response.status(201).json({ category });
});

adminCatalogRouter.patch('/categories/:id', async (request, response) => {
  const id = parseAdminId(request.params.id, 'category');
  const category = await saveCategory(getDatabaseClient(), request.body, id);
  response.json({ category });
});

adminCatalogRouter.delete('/categories/:id', async (request, response) => {
  const id = parseAdminId(request.params.id, 'category');
  await deleteCategory(getDatabaseClient(), id);
  response.sendStatus(204);
});
