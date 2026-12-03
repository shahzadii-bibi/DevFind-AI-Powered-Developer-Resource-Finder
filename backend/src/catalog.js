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

export async function listResources(database, { category, page, q, sort }) {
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
  const direction = sort === 'name-desc' ? Prisma.sql`DESC` : Prisma.sql`ASC`;
  const offset = (page - 1) * pageSize;
  const categoryExists = category
    ? Prisma.sql`EXISTS (SELECT 1 FROM "Category" WHERE slug = ${category})`
    : Prisma.sql`true`;

  // Keep the count and page in the same snapshot, including when a page is empty.
  const rows = await database.$queryRaw`
    WITH matched AS (
      SELECT r.id, r.name, r.description, r.url, r.tags, c.name AS "categoryName", c.slug AS "categorySlug"
      FROM "Resource" r
      JOIN "Category" c ON c.id = r."categoryId"
      ${where}
    ),
    totals AS (
      SELECT count(*)::int AS total, ${categoryExists} AS "categoryExists" FROM matched
    ),
    page_rows AS (
      SELECT * FROM matched ORDER BY lower(name) ${direction}, id ASC LIMIT ${pageSize} OFFSET ${offset}
    )
    SELECT page_rows.*, totals.total, totals."categoryExists"
    FROM totals LEFT JOIN page_rows ON true
    ORDER BY lower(page_rows.name) ${direction}, page_rows.id ASC
  `;

  const { total, categoryExists: validCategory } = rows[0];
  if (!validCategory) {
    throw new CatalogRequestError(404, 'Category not found.');
  }

  const resources = rows.filter(({ id }) => id !== null)
    .map(({ id, name, description, url, tags, categoryName, categorySlug }) => ({
      id, name, description, url, tags, category: { name: categoryName, slug: categorySlug },
    }));

  return { resources, pagination: { page, pageSize, total } };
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
