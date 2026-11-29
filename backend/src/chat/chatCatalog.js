import { Prisma } from '../generated/prisma/client.ts';

const candidateLimit = 8;
const categoryFields = { name: true, slug: true };

export async function getChatResources(database, ids) {
  if (ids.length === 0) {
    return [];
  }
  const records = await database.resource.findMany({
    where: { id: { in: ids } },
    include: { category: { select: categoryFields } },
  });
  const byId = new Map(records.map((resource) => [resource.id, resource]));
  return ids.map((id) => byId.get(id)).filter(Boolean);
}

export async function rankChatResources(database, { keywords, categories = [], exclude = [], closeMatchesOnly = false }) {
  const scores = keywords.map((word) => {
    const pattern = '%' + word.replace(/[\\%_]/g, '\\$&') + '%';
    return Prisma.sql`CASE
      WHEN r.name ILIKE ${pattern} THEN 5
      WHEN EXISTS (SELECT 1 FROM unnest(r.tags) AS resource_tag(tag) WHERE resource_tag.tag ILIKE ${pattern}) THEN 4
      WHEN r.description ILIKE ${pattern} OR c.name ILIKE ${pattern} THEN 2
      ELSE 0 END`;
  });
  if (categories.length > 0) {
    scores.push(Prisma.sql`CASE WHEN c.slug IN (${Prisma.join(categories)}) THEN 8 ELSE 0 END`);
  }
  if (scores.length === 0) {
    return [];
  }

  const excluded = exclude.length ? Prisma.sql`WHERE r.id NOT IN (${Prisma.join(exclude)})` : Prisma.empty;
  const ranked = await database.$queryRaw`
    SELECT id, score FROM (
      SELECT r.id, lower(r.name) AS name, ${Prisma.join(scores, ' + ')} AS score
      FROM "Resource" r JOIN "Category" c ON c.id = r."categoryId"
      ${excluded}
    ) AS matches
    WHERE score > 0
    ORDER BY score DESC, name ASC, id ASC
    LIMIT ${candidateLimit}
  `;
  const topScore = ranked[0]?.score ?? 0;
  const matches = closeMatchesOnly ? ranked.filter(({ score }) => score >= topScore * 0.7) : ranked;
  return getChatResources(database, matches.map(({ id }) => id));
}
