import { Prisma } from './generated/prisma/client.ts';

const pageSize = 12;

export class CatalogRequestError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function parseCatalogQuery({ category, page = '1', q, sort = 'name-asc' }) {
  if (typeof page !== 'string' || !/^[1-9]\d*$/.test(page) || (Number(page) - 1) * pageSize > 2_147_483_647) {
    throw new CatalogRequestError(400, 'Use a valid page number.');
  }
  if (sort !== 'name-asc' && sort !== 'name-desc') {
    throw new CatalogRequestError(400, 'Sort by name ascending or descending.');
  }
  if (category !== undefined && (typeof category !== 'string' || category.length > 100 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(category))) {
    throw new CatalogRequestError(400, 'Choose a valid category.');
  }
  if (q !== undefined && (typeof q !== 'string' || q.trim().length === 0 || q.trim().length > 150)) {
    throw new CatalogRequestError(400, 'Enter a search term between 1 and 150 characters.');
  }

  return { category, page: Number(page), q: q?.trim(), sort };
}

export function listCategories(database) {
  return database.category.findMany({
    orderBy: { name: 'asc' },
    select: { name: true, slug: true },
  });
}

export function listResources(database, { category, page, q, sort }) {
  return database.$transaction(async (transaction) => {
    if (category && !(await transaction.category.findUnique({ where: { slug: category }, select: { id: true } }))) {
      throw new CatalogRequestError(404, 'Category not found.');
    }

    const filters = [];
    if (category) {
      filters.push(Prisma.sql`c.slug = ${category}`);
    }
    if (q) {
      const pattern = '%' + q.replace(/[\\%_]/g, '\\$&') + '%';
      filters.push(Prisma.sql`(
        r.name ILIKE ${pattern}
        OR r.description ILIKE ${pattern}
        OR c.name ILIKE ${pattern}
        OR EXISTS (SELECT 1 FROM unnest(r.tags) AS resource_tag(tag) WHERE resource_tag.tag ILIKE ${pattern})
      )`);
    }

    const where = filters.length ? Prisma.sql`WHERE ${Prisma.join(filters, ' AND ')}` : Prisma.empty;
    const source = Prisma.sql`FROM "Resource" r JOIN "Category" c ON c.id = r."categoryId" ${where}`;
    const direction = sort === 'name-desc' ? Prisma.sql`DESC` : Prisma.sql`ASC`;
    const offset = (page - 1) * pageSize;
    const [{ count: total }] = await transaction.$queryRaw`SELECT count(*)::int AS count ${source}`;
    const rows = await transaction.$queryRaw`
      SELECT r.id, r.name, r.description, r.url, r.tags, c.name AS "categoryName", c.slug AS "categorySlug"
      ${source}
      ORDER BY lower(r.name) ${direction}, r.id ASC
      LIMIT ${pageSize} OFFSET ${offset}
    `;

    const resources = rows.map(({ categoryName, categorySlug, ...resource }) => ({
      ...resource,
      category: { name: categoryName, slug: categorySlug },
    }));

    return { resources, pagination: { page, pageSize, total } };
  }, { isolationLevel: 'RepeatableRead' });
}

export async function getResource(database, rawId) {
  if (!/^[1-9]\d*$/.test(rawId) || Number(rawId) > 2_147_483_647) {
    throw new CatalogRequestError(404, 'Resource not found.');
  }

  const resource = await database.resource.findUnique({
    where: { id: Number(rawId) },
    include: { category: { select: { name: true, slug: true } } },
  });
  if (!resource) {
    throw new CatalogRequestError(404, 'Resource not found.');
  }

  return resource;
}
