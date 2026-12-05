import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { sendChat } from '../api/chat.js';
import ChatResources from '../components/ChatResources.jsx';
import ChatWebSearch from '../components/ChatWebSearch.jsx';
import Icon from '../components/Icon.jsx';

const comparisonLimit = 6;

const examples = [
  'Find a browser tool for testing REST APIs',
  'Where can I practice SQL?',
  'Find a tool for checking a regular expression',
];

export default function ChatPage() {
  const { pathname, search, hash, state } = useLocation();
  const navigate = useNavigate();
  const searchDraft = typeof state?.searchDraft === 'string' ? state.searchDraft : '';
  const [draft, setDraft] = useState(() => searchDraft.slice(0, 500));
  const [turns, setTurns] = useState([]);
  const [context, setContext] = useState(undefined);
  const [selectedIds, setSelectedIds] = useState([]);
  const [isPending, setPending] = useState(false);
  const request = useRef(null);
  const nextId = useRef(0);
  const lastTurn = useRef(null);
  const selectionLimitReached = selectedIds.length >= comparisonLimit;

  useEffect(() => {
    if (searchDraft) {
      navigate({ pathname, search, hash }, { replace: true, state: null });
    }
  }, [hash, navigate, pathname, search, searchDraft]);

  useEffect(() => () => request.current?.abort(), []);
  useEffect(() => {
    if (turns.length) {
      lastTurn.current?.scrollIntoView({ block: 'nearest' });
    }
  }, [turns]);

  async function submit(message, selection = []) {
    const text = message.trim();
    if (!text || request.current) {
      return;
    }

    const controller = new AbortController();
    request.current = controller;
    const id = ++nextId.current;
    const input = { message: text, context, selectedIds: selection };
    setPending(true);
    setDraft('');
    setTurns((previous) => [...previous, { id, input }]);

    try {
      const reply = await sendChat(input, controller.signal);
      if (!controller.signal.aborted) {
        setContext(reply.context);
        setSelectedIds((previous) => previous.filter((resourceId) => reply.context.shownIds.includes(resourceId)));
        setTurns((previous) => previous.map((turn) => turn.id === id ? { ...turn, reply } : turn));
      }
    } catch (error) {
      if (!controller.signal.aborted) {
        setTurns((previous) => previous.map((turn) => turn.id === id ? { ...turn, error: error.message } : turn));
      }
    } finally {
      if (!controller.signal.aborted) {
        request.current = null;
        setPending(false);
      }
    }
  }

  function toggleSelection(id, checked) {
    setSelectedIds((previous) => checked ? [...previous, id] : previous.filter((item) => item !== id));
  }

  return (
    <main id="main-content" tabIndex={-1} className="page-shell max-w-[55rem]">
      <div className="mb-6 sm:mb-8">
        <h1 className="page-title">Ask DevFind</h1>
        <p className="mt-3 text-base leading-relaxed text-muted">Describe what you need and find matching tools in the directory.</p>
      </div>

      <div className="space-y-5 empty:hidden">
        {turns.map((turn) => (
          <section aria-label="Chat turn" className="min-w-0" key={turn.id}>
            <p className="ml-auto w-fit max-w-[90%] rounded-2xl rounded-br-md bg-brand-light px-4 py-3 text-sm leading-relaxed font-medium wrap-anywhere whitespace-pre-wrap">{turn.input.message}</p>
            <div className="panel mt-3 px-4 py-4 sm:px-5">
              <p className="mb-2 flex items-center gap-2 text-sm font-semibold"><Icon name="chat" className="size-4 text-brand" />DevFind</p>
              {!turn.reply && !turn.error && <p className="flex items-center gap-2 text-sm text-muted" role="status"><span aria-hidden="true" className="size-2 rounded-full bg-brand motion-safe:animate-pulse" />Finding resources…</p>}
              {turn.error && <p className="feedback-error" role="alert">{turn.error}</p>}
              {turn.reply && (
                <>
                  <p className="text-sm leading-relaxed wrap-anywhere whitespace-pre-wrap text-muted" role="status">{turn.reply.message}</p>
                  {turn.reply.resources.length > 0 && (
                    <ChatResources
                      reply={turn.reply}
                      selectedIds={selectedIds}
                      shownIds={context?.shownIds ?? []}
                      isPending={isPending}
                      selectionLimitReached={selectionLimitReached}
                      onSelection={toggleSelection}
                    />
                  )}
                  {!turn.reply.resources.length && <Link className="text-link mt-2 inline-block text-sm" to="/">Browse the directory</Link>}
                  {turn.reply.webSearchQuery && <ChatWebSearch query={turn.reply.webSearchQuery} />}
                </>
              )}
              {turn.id === turns.at(-1).id && (turn.error || turn.reply?.kind === 'fallback') && (
                <button
                  className="button button-secondary mt-3"
                  disabled={isPending}
                  onClick={() => submit(turn.input.message, turn.input.selectedIds)}
                  type="button"
                >
                  Try again
                </button>
              )}
            </div>
          </section>
        ))}
        {turns.length > 0 && <div className="scroll-mb-40" ref={lastTurn} />}
      </div>

      <div className={'glass rounded-2xl p-2.5 sm:p-3 ' + (turns.length ? 'sticky bottom-3 z-10 mt-4' : '')}>
        {selectedIds.length > 0 && (
          <div className="mb-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
            <button
              className="button button-secondary"
              disabled={isPending || selectedIds.length < 2}
              onClick={() => submit('Compare the selected websites.', selectedIds)}
              type="button"
            >
              Compare selected ({selectedIds.length})
            </button>
            <button className="button button-quiet" disabled={isPending} onClick={() => setSelectedIds([])} type="button">
              Clear selection
            </button>
            {selectedIds.length === 1 && <span className="text-muted">Select one more website.</span>}
            {selectionLimitReached && <span className="text-muted" role="status">You can compare up to {comparisonLimit} websites.</span>}
          </div>
        )}
        <form onSubmit={(event) => { event.preventDefault(); submit(draft); }}>
          <label className="sr-only" htmlFor="chat-message">Your message</label>
          <div className="flex items-end gap-2">
            <textarea
              className="control max-h-36 flex-1 resize-y leading-relaxed"
              id="chat-message"
              maxLength={500}
              onChange={(event) => setDraft(event.target.value)}
              placeholder={turns.length ? 'Ask a follow-up' : 'What are you trying to do?'}
              rows={2}
              value={draft}
            />
            <button
              className="button button-primary"
              disabled={isPending || !draft.trim()}
              type="submit"
            >
              Send <Icon name="arrowUp" />
            </button>
          </div>
          <p className="mt-1.5 text-right font-mono text-xs text-muted">{draft.length}/500</p>
        </form>
      </div>
      {turns.length === 0 && (
        <section aria-labelledby="suggested-questions" className="mt-7">
          <h2 id="suggested-questions" className="mb-3 text-sm font-semibold">Suggested questions</h2>
          <ul className="grid gap-2 sm:grid-cols-3">
            {examples.map((example) => (
              <li className="min-w-0" key={example}>
                <button className="panel flex min-h-14 w-full cursor-pointer items-center justify-between gap-2 px-3 py-3 text-left text-sm leading-snug font-medium hover:border-brand hover:text-brand motion-safe:transition-colors sm:h-full sm:px-4" type="button" onClick={() => submit(example)}>
                  {example}
                  <Icon name="arrowRight" className="size-4 text-brand" />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
