import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { sendChat } from '../api/chat.js';
import ChatResources from '../components/ChatResources.jsx';

const examples = [
  'Find a browser tool for testing REST APIs',
  'Where can I practice SQL?',
  'Find a tool for checking a regular expression',
];

export default function ChatPage() {
  const [draft, setDraft] = useState('');
  const [turns, setTurns] = useState([]);
  const [context, setContext] = useState(undefined);
  const [selectedIds, setSelectedIds] = useState([]);
  const [isPending, setPending] = useState(false);
  const request = useRef(null);
  const nextId = useRef(0);
  const lastTurn = useRef(null);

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
    <main className="mx-auto flex min-h-[calc(100dvh-61px)] max-w-4xl flex-col px-5 pb-6 pt-9 sm:px-9 sm:pt-12">
      <div className="border-b border-line pb-5">
        <h1 className="text-4xl font-semibold tracking-tight">Ask DevFind</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">Describe what you need and find matching tools in the directory.</p>
      </div>

      <div className="flex-1">
        {turns.length === 0 && (
          <div className="py-7">
            <h2 className="mb-2 font-mono text-xs text-muted">Try a question</h2>
            <ul className="divide-y divide-line border-y border-line">
              {examples.map((example) => (
                <li key={example}>
                  <button className="w-full cursor-pointer py-3 text-left text-sm text-brand hover:underline" type="button" onClick={() => submit(example)}>
                    {example}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {turns.map((turn) => (
          <section aria-label="Chat turn" className="border-b border-line py-6" key={turn.id}>
            <p className="max-w-prose whitespace-pre-wrap break-words text-base font-medium">{turn.input.message}</p>
            <div className="mt-3 border-l-2 border-brand-light pl-3 sm:pl-4">
              {!turn.reply && !turn.error && <p className="text-sm text-muted" role="status">Finding resources…</p>}
              {turn.error && <p className="text-sm text-muted" role="alert">{turn.error}</p>}
              {turn.reply && (
                <>
                  <p className="text-sm leading-relaxed text-muted" role="status">{turn.reply.message}</p>
                  {turn.reply.resources.length > 0 && (
                    <ChatResources
                      reply={turn.reply}
                      selectedIds={selectedIds}
                      shownIds={context?.shownIds ?? []}
                      isPending={isPending}
                      onSelection={toggleSelection}
                    />
                  )}
                  {!turn.reply.resources.length && <Link className="mt-2 inline-block text-sm text-brand underline" to="/">Browse the directory</Link>}
                </>
              )}
              {turn.id === turns.at(-1).id && (turn.error || turn.reply?.kind === 'fallback') && (
                <button
                  className="mt-3 cursor-pointer text-sm font-medium text-brand underline disabled:opacity-45"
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
        <div className="scroll-mb-40" ref={lastTurn} />
      </div>

      <div className="sticky bottom-0 mt-6 border-t border-line bg-paper pt-3">
        {selectedIds.length > 0 && (
          <div className="mb-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
            <button
              className="cursor-pointer font-semibold text-brand underline disabled:cursor-default disabled:no-underline disabled:opacity-55"
              disabled={isPending || selectedIds.length < 2}
              onClick={() => submit('Compare the selected websites.', selectedIds)}
              type="button"
            >
              Compare selected ({selectedIds.length})
            </button>
            {selectedIds.length === 1 && <span className="text-muted">Select one more website.</span>}
          </div>
        )}
        <form onSubmit={(event) => { event.preventDefault(); submit(draft); }}>
          <label className="sr-only" htmlFor="chat-message">Your message</label>
          <div className="flex items-end gap-2">
            <textarea
              className="min-w-0 flex-1 resize-y rounded-sm border border-line bg-white px-3 py-2.5 text-sm leading-relaxed placeholder:text-muted"
              id="chat-message"
              maxLength={500}
              onChange={(event) => setDraft(event.target.value)}
              placeholder={turns.length ? 'Ask a follow-up' : 'What are you trying to do?'}
              rows={2}
              value={draft}
            />
            <button
              className="cursor-pointer rounded-sm bg-brand px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand/90 disabled:cursor-default disabled:opacity-45"
              disabled={isPending || !draft.trim()}
              type="submit"
            >
              Send
            </button>
          </div>
          <p className="mt-1.5 text-right font-mono text-xs text-muted">{draft.length}/500</p>
        </form>
      </div>
    </main>
  );
}
