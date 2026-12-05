import { CatalogRequestError } from '../catalog.js';

const maxResults = 5;
const previewLength = 160;
const sentences = new Intl.Segmenter('en', { granularity: 'sentence' });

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

function makePreview(content, title) {
  if (typeof content !== 'string') {
    return '';
  }

  // Search excerpts can include page headings, navigation, and source code.
  const prose = content
    .replace(/\x60{3}[\s\S]*?\x60{3}/g, '\n')
    .replace(/!?\[([^\]\n]*)\]\([^\s)]+\)/g, '$1')
    .replace(/(?:^|\s)#{1,6}\s+/g, '\n')
    .replace(/\s+[-*]\s+|\s*·\s+/g, '\n')
    .replace(/\x60([\w.+#-]+)\x60/g, '$1')
    .replace(/\x60[^\x60\n]+\x60/g, '\n');
  const leadingTitle = title.split(/\s+\|\s+|\s+·\s+/u)[0];
  const parts = [];

  for (const line of prose.split(/\n+/)) {
    const text = line.trim().replace(/\*{2}|_{2}/g, '').replace(/\s+/g, ' ');
    const body = text.toLowerCase().startsWith(leadingTitle.toLowerCase() + ' ')
      ? text.slice(leadingTitle.length).trim()
      : text;

    for (const { segment } of sentences.segment(body)) {
      const sentence = segment.trim();
      const words = sentence.match(/[\p{L}\p{N}]+/gu) ?? [];
      if (words.length < 5 || sentence.toLowerCase() === title.toLowerCase() ||
          /[{}]|\b(?:sign up|log in|click here|all rights reserved|cookie policy)\b/i.test(sentence) ||
          /^(?:open the|review this|skip to|try it|npm |git clone |zig build )/i.test(sentence) ||
          /^(?:the )?(?:most powerful|best ever)\b/i.test(sentence)) {
        continue;
      }

      const preview = [...parts, sentence].join(' ');
      if (preview.length > previewLength) {
        if (parts.length) {
          return parts.join(' ');
        }
        return sentence.slice(0, previewLength).replace(/\s+\S*$/, '').replace(/[,;:]$/, '') + '…';
      }
      parts.push(sentence);
      if (parts.length === 2) {
        return preview;
      }
    }
  }
  return parts.join(' ');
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

    const snippet = makePreview(item.content, title);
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
