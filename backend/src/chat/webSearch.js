import { CatalogRequestError } from '../catalog.js';

const maxResults = 5;

export function webSearchEnabled() {
  return Boolean(process.env.TAVILY_API_KEY?.trim());
}

export function parseWebSearchQuery(body) {
  const query = typeof body?.query === 'string' ? body.query.trim() : '';
  if (!query || query.length > 500) {
    throw new CatalogRequestError(400, 'Enter a search query between 1 and 500 characters.');
  }
  return query;
}

function normalizeResults(results) {
  const matches = [];
  const seen = new Set();

  for (const item of results) {
    const title = typeof item?.title === 'string' ? item.title.trim().slice(0, 180) : '';
    if (!title || typeof item.url !== 'string' || item.url.length > 2048) {
      continue;
    }

    let url;
    try {
      url = new URL(item.url);
    } catch {
      continue;
    }
    if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) {
      continue;
    }
    url.hash = '';
    if (seen.has(url.href)) {
      continue;
    }
    seen.add(url.href);

    const snippet = typeof item.content === 'string' ? item.content.trim().slice(0, 320) : '';
    matches.push({ title, url: url.href, domain: url.hostname, snippet });
    if (matches.length === maxResults) {
      break;
    }
  }

  return matches;
}

export async function searchWeb(query) {
  if (!webSearchEnabled()) {
    throw new CatalogRequestError(503, 'Web search is currently unavailable. You can still browse the directory.');
  }

  let response;
  try {
    response = await fetch('https://api.tavily.com/search', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + process.env.TAVILY_API_KEY.trim(),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        query,
        search_depth: 'basic',
        auto_parameters: false,
        max_results: maxResults,
        include_answer: false,
        include_raw_content: false,
        safe_search: true,
      }),
      signal: AbortSignal.timeout(7000),
    });
  } catch {
    throw new CatalogRequestError(503, 'Web search could not respond. Try again shortly.');
  }

  if ([402, 429, 432, 433].includes(response.status)) {
    throw new CatalogRequestError(429, 'Web search has reached its usage limit. You can still browse the directory.');
  }
  const payload = response.ok ? await response.json().catch(() => null) : null;
  if (!Array.isArray(payload?.results)) {
    throw new CatalogRequestError(503, 'Web search could not respond. Try again shortly.');
  }
  return normalizeResults(payload.results);
}
