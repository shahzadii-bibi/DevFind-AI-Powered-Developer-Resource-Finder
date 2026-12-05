import { useEffect, useRef, useState } from 'react';
import { searchChatWeb } from '../api/chat.js';
import Icon from './Icon.jsx';

export default function ChatWebSearch({ query }) {
  const [results, setResults] = useState(null);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const request = useRef(null);

  useEffect(() => () => request.current?.abort(), []);

  async function search() {
    if (request.current) {
      return;
    }
    const controller = new AbortController();
    request.current = controller;
    setPending(true);
    setError('');

    try {
      const response = await searchChatWeb(query, controller.signal);
      if (!controller.signal.aborted) {
        setResults(response.results);
      }
    } catch (failure) {
      if (!controller.signal.aborted) {
        setError(failure.message);
      }
    } finally {
      if (!controller.signal.aborted) {
        request.current = null;
        setPending(false);
      }
    }
  }

  return (
    <section aria-label="Web search" className="mt-4 border-t border-line pt-3">
      {results === null && (
        <button className="button button-secondary" disabled={pending} onClick={search} type="button">
          <Icon name="search" />
          {error ? 'Retry web search' : 'Search the web'}
        </button>
      )}
      {pending && <p className="mt-2 text-sm text-muted" role="status">Searching the web…</p>}
      {error && <p className="feedback-error mt-2" role="alert">{error}</p>}
      {results !== null && (
        <>
          <h3 className="text-sm font-semibold">Web results</h3>
          {results.length === 0 ? (
            <p className="mt-2 text-sm text-muted" role="status">No web results found.</p>
          ) : (
            <ul aria-label="External search results" className="divide-y divide-line">
              {results.map(({ domain, snippet, title, url }) => (
                <li className="min-w-0 py-3 last:pb-0" key={url}>
                  <p className="mb-1 text-xs font-medium wrap-anywhere text-muted">{domain}</p>
                  <a className="text-link inline-flex items-baseline gap-2 text-sm font-semibold" href={url} rel="noopener noreferrer" target="_blank">
                    <span className="wrap-anywhere">{title}<span className="sr-only"> (opens in a new tab)</span></span>
                    <Icon name="arrowUpRight" />
                  </a>
                  {snippet && <p className="mt-1.5 text-sm leading-relaxed text-muted wrap-anywhere">{snippet}</p>}
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}
