import { CatalogRequestError, listCategories } from '../catalog.js';
import { getChatResources, rankChatResources } from './chatCatalog.js';
import { chooseEvidence, GroqUnavailable, interpretRequest } from './groq.js';
import { webSearchEnabled } from './webSearch.js';

const maxShown = 64;
const maxSelected = 6;
const ignoredWords = new Set('about after and are can compare could does find for from have help how into just learn looking more need one only some suggest tell test that the them then these this those tool tools use want website websites what when where which with would you your'.split(' '));

function listOfIds(value, limit) {
  if (!Array.isArray(value) || value.length > limit ||
      value.some((id) => !Number.isInteger(id) || id < 1 || id > 2_147_483_647)) {
    throw new CatalogRequestError(400, 'The selected resources are invalid.');
  }
  return [...new Set(value)];
}

export function parseChatRequest(body) {
  const message = typeof body?.message === 'string' ? body.message.trim() : '';
  if (!message || message.length > 500) {
    throw new CatalogRequestError(400, 'Enter a message between 1 and 500 characters.');
  }

  const context = body.context ?? {};
  const topic = context.topic ?? '';
  const keywords = context.keywords ?? [];
  if (typeof context !== 'object' || Array.isArray(context) ||
      typeof topic !== 'string' || topic.length > 500 || !Array.isArray(keywords) || keywords.length > 6 ||
      keywords.some((term) => typeof term !== 'string' || term.length > 50)) {
    throw new CatalogRequestError(400, 'The chat context is invalid.');
  }
  const shownIds = listOfIds(context.shownIds ?? [], maxShown);
  const recentIds = listOfIds(context.recentIds ?? [], maxSelected).filter((id) => shownIds.includes(id));
  const selectedIds = listOfIds(body.selectedIds ?? [], maxSelected);
  if (selectedIds.length && (selectedIds.length < 2 || selectedIds.some((id) => !shownIds.includes(id)))) {
    throw new CatalogRequestError(400, 'Select two or more resources from this chat.');
  }

  return { message, context: { topic, shownIds, recentIds, keywords: keywordList(keywords) }, selectedIds };
}

function keywordList(words) {
  return [...new Set(words
    .filter((word) => typeof word === 'string')
    .map((word) => word.trim().toLowerCase())
    .filter((word) => word.length >= 2 && word.length <= 50 && !ignoredWords.has(word)))]
    .slice(0, 6);
}

function naturalKeywords(text) {
  return keywordList(text.match(/[\p{L}\p{N}+#.-]+/gu) ?? []);
}

export function filterRequiredTerms(resources, terms, requestText) {
  const required = [...new Set(terms
    .filter((term) => typeof term === 'string')
    .map((term) => term.trim().toLowerCase())
    .filter((term) => term.length > 0 && term.length <= 50))]
    .slice(0, 6)
    .map((term) => new RegExp('(?:^|[^\\p{L}\\p{N}+#])' + RegExp.escape(term) + '(?=$|[^\\p{L}\\p{N}+#])', 'iu'))
    .filter((matcher) => matcher.test(requestText));

  return resources.filter((resource) => {
    const fields = [resource.name, resource.description, ...resource.tags];
    return required.every((matcher) => fields.some((field) => matcher.test(field)));
  });
}

export function groundEvidence(resources, items) {
  const evidenceById = new Map();

  for (const item of items) {
    const resource = resources.find((candidate) => candidate.id === item?.id);
    const evidence = typeof item?.evidence === 'string' ? item.evidence.trim() : '';
    if (!resource || evidenceById.has(resource.id) || !evidence) {
      continue;
    }
    if (item.source === 'description' && evidence.length >= 5 && resource.description.includes(evidence)) {
      evidenceById.set(resource.id, evidence);
    }
    if (item.source === 'tag' && resource.tags.includes(evidence)) {
      evidenceById.set(resource.id, 'Catalog tag: ' + evidence);
    }
  }

  return resources
    .filter((resource) => evidenceById.has(resource.id))
    .map((resource) => ({ ...resource, reason: evidenceById.get(resource.id) }));
}

function reply(kind, message, context, resources = []) {
  return { kind, message, context, resources };
}

async function keywordFallback(database, message, context, selectedIds, topicHint) {
  const selected = await getChatResources(database, selectedIds);
  const followUp = context.topic && /\b(which|those|these|alternatives?|more|compare|it|them)\b/i.test(message);
  const topic = topicHint || (followUp || selected.length ? context.topic : message);
  const keywords = selected.length
    ? keywordList(selected.map(({ name }) => name))
    : (topic === context.topic && context.keywords.length ? context.keywords : naturalKeywords(topic));
  const matches = await rankChatResources(database, { keywords, closeMatchesOnly: true });
  const note = matches.length > 0
    ? 'The AI assistant is unavailable. These are keyword results from the directory.'
    : 'The AI assistant is unavailable, and the directory has no keyword matches for this request.';
  return reply('fallback', note, { ...context, topic, keywords: topic === context.topic ? context.keywords : keywords }, matches.slice(0, maxSelected));
}

export async function runChat(database, { message, context, selectedIds }) {
  const signal = AbortSignal.timeout(8500);
  let topicHint;
  try {
    const references = await getChatResources(database, context.shownIds);
    let intent;
    let categorySlugs = [];

    if (selectedIds.length) {
      intent = { action: 'compare', ids: selectedIds, keywords: [], unknownReference: false };
    } else {
      const categories = await listCategories(database);
      intent = await interpretRequest({
        message,
        topic: context.topic,
        recentIds: context.recentIds,
        recommendations: references.map(({ id, name }) => ({ id, name })),
        categories,
      }, signal);
      const slugs = new Set(categories.map(({ slug }) => slug));
      categorySlugs = [...new Set(intent.categorySlugs)].filter((slug) => slugs.has(slug)).slice(0, 3);
    }

    const { action } = intent;
    if (action === 'unsupported') {
      return reply('notice', 'Ask me for a website or tool for a development task.', context);
    }

    topicHint = action === 'recommend' ? message : context.topic || message;
    const direct = action === 'compare' || action === 'details';
    const requested = intent.ids.length ? intent.ids : context.recentIds;
    const requestedIds = [...new Set(requested)].slice(0, action === 'details' ? 1 : maxSelected);
    const minimum = action === 'compare' ? 2 : 1;
    let resources;
    let keywords = context.keywords;

    if (direct) {
      const byId = new Map(references.map((resource) => [resource.id, resource]));
      resources = requestedIds.map((id) => byId.get(id)).filter(Boolean);
      if (intent.unknownReference || resources.length !== requestedIds.length || resources.length < minimum) {
        const note = action === 'compare'
          ? 'Choose at least two websites recommended in this chat to compare.'
          : 'Choose a website recommended in this chat.';
        return reply('notice', note, context);
      }
    } else {
      keywords = keywordList(intent.keywords);
      if (keywords.length === 0) {
        keywords = naturalKeywords(topicHint);
      }
      resources = await rankChatResources(database, {
        keywords,
        categories: categorySlugs,
        exclude: action === 'alternatives' ? context.shownIds : [],
      });
      resources = filterRequiredTerms(resources, intent.requiredTerms, topicHint + ' ' + message);
    }

    const evidence = resources.length ? await chooseEvidence({
      action,
      message,
      topic: topicHint,
      candidates: resources.map(({ id, name, description, tags }) => ({ id, name, description, tags })),
    }, signal) : [];
    const grounded = groundEvidence(resources, evidence).slice(0, maxSelected);
    if (grounded.length < minimum) {
      const note = direct
        ? 'The directory does not have enough information to answer that request.'
        : action === 'alternatives'
          ? 'I found no additional matches in the DevFind catalog.'
          : 'I found no suitable match in the DevFind catalog.';
      const result = reply('notice', note, context);
      if (!direct && webSearchEnabled()) {
        result.webSearchQuery = topicHint;
      }
      return result;
    }

    if (direct) {
      const note = action === 'compare'
        ? 'Here’s how the selected resources compare based on their catalog entries.'
        : 'Here’s what the directory records about that resource.';
      return reply(action, note, context, grounded);
    }

    const ids = grounded.map(({ id }) => id);
    const shownIds = [...new Set([...context.shownIds, ...ids])].slice(-maxShown);
    return reply('recommendations', action === 'alternatives' ? 'Here are more matches.' : 'Here are the best matches in the directory.', {
      topic: topicHint,
      keywords,
      shownIds,
      recentIds: ids,
    }, grounded);
  } catch (error) {
    if (!(error instanceof GroqUnavailable)) {
      throw error;
    }
    return keywordFallback(database, message, context, selectedIds, topicHint);
  }
}
