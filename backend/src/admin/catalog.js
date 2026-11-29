import { randomBytes } from 'node:crypto';
import { CatalogRequestError } from '../catalog.js';

export function parseAdminId(value, label = 'record') {
  if (!['number', 'string'].includes(typeof value) || !/^[1-9]\d*$/.test(String(value)) ||
      Number(value) > 2_147_483_647) {
    throw new CatalogRequestError(400, 'Choose a valid ' + label + '.');
  }
  return Number(value);
}

function requiredText(value, label, maxLength) {
  const text = typeof value === 'string' ? value.trim() : '';
  if (!text || text.length > maxLength) {
    throw new CatalogRequestError(400, label + ' must be between 1 and ' + maxLength + ' characters.');
  }
  return text;
}

export function parseResourceInput(input) {
  const name = requiredText(input?.name, 'Name', 150);
  const description = requiredText(input?.description, 'Description', 2000);
  const rawUrl = requiredText(input?.url, 'URL', 2048);
  const categoryId = parseAdminId(input?.categoryId, 'category');
  let url;

  try {
    url = new URL(rawUrl);
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.href.length > 2048) {
      throw new Error('Invalid website URL');
    }
  } catch {
    throw new CatalogRequestError(400, 'Enter a valid HTTP or HTTPS website URL.');
  }

  const providedTags = input?.tags ?? [];
  if (!Array.isArray(providedTags) || providedTags.length > 20) {
    throw new CatalogRequestError(400, 'Enter up to 20 tags.');
  }
  const tags = [];
  const seen = new Set();
  for (const value of providedTags) {
    const tag = requiredText(value, 'Each tag', 50);
    const key = tag.toLowerCase();
    if (!seen.has(key)) {
      tags.push(tag);
      seen.add(key);
    }
  }

  return { name, url: url.href, description, categoryId, tags };
}

export function parseCategoryInput(input) {
  return requiredText(input?.name, 'Category name', 120);
}

export async function listAdminCategories(database) {
  const categories = await database.category.findMany({
    orderBy: { name: 'asc' },
    select: { id: true, name: true, slug: true, _count: { select: { resources: true } } },
  });
  return categories.map(({ _count, ...category }) => ({ ...category, resourceCount: _count.resources }));
}

export async function saveResource(database, input, id) {
  const data = parseResourceInput(input);
  try {
    return await (id
      ? database.resource.update({ where: { id }, data })
      : database.resource.create({ data }));
  } catch (error) {
    if (error.code === 'P2002') {
      throw new CatalogRequestError(409, 'A resource with this URL already exists.');
    }
    if (error.code === 'P2003') {
      throw new CatalogRequestError(400, 'Choose a category that still exists.');
    }
    if (error.code === 'P2025') {
      throw new CatalogRequestError(404, 'Resource not found.');
    }
    throw error;
  }
}

export async function saveCategory(database, input, id) {
  const name = parseCategoryInput(input);
  try {
    if (id) {
      return await database.category.update({ where: { id }, data: { name } });
    }

    const prefix = name.normalize('NFKD').toLowerCase().replace(/\p{M}/gu, '')
      .replace(/[^a-z0-9]+/g, '-').slice(0, 80).replace(/^-|-$/g, '') || 'category';
    const slug = prefix + '-' + randomBytes(5).toString('hex');
    return await database.category.create({ data: { name, slug } });
  } catch (error) {
    if (error.code === 'P2002') {
      throw new CatalogRequestError(409, 'A category with this name already exists.');
    }
    if (error.code === 'P2025') {
      throw new CatalogRequestError(404, 'Category not found.');
    }
    throw error;
  }
}

export async function deleteResource(database, id) {
  try {
    await database.resource.delete({ where: { id } });
  } catch (error) {
    if (error.code === 'P2025') {
      throw new CatalogRequestError(404, 'Resource not found.');
    }
    throw error;
  }
}

export async function deleteCategory(database, id) {
  try {
    await database.category.delete({ where: { id } });
  } catch (error) {
    if (error.code === 'P2003') {
      throw new CatalogRequestError(409, 'Move or delete the resources in this category before deleting it.');
    }
    if (error.code === 'P2025') {
      throw new CatalogRequestError(404, 'Category not found.');
    }
    throw error;
  }
}
