import { Link } from 'react-router';
import { VisitWebsite } from './ResourceRow.jsx';

export default function ChatResources({ reply, selectedIds, shownIds, isPending, selectionLimitReached, onSelection }) {
  const recommendations = reply.kind === 'recommendations';
  const compare = reply.kind === 'compare';
  const label = reply.kind === 'fallback' ? 'Directory results' : compare ? 'Comparison' : 'Resources';

  return (
    <div className="mt-4 border-t border-line pt-3">
      <p className="text-sm font-semibold">{label}</p>
      <ul aria-label={label} className="divide-y divide-line">
        {reply.resources.map((resource) => {
          const selectable = recommendations && shownIds.includes(resource.id);
          const selected = selectedIds.includes(resource.id);

          return (
            <li key={resource.id} className="min-w-0 py-3 last:pb-0">
              <p className="category-label">{resource.category.name}</p>
              <h3 className="mt-1.5 text-lg font-semibold tracking-tight wrap-anywhere">
                <Link className="underline-offset-4 hover:text-brand hover:underline" to={'/resources/' + resource.id}>{resource.name}</Link>
              </h3>
              {(!resource.reason || !resource.description.includes(resource.reason)) && (
                <p className="mt-2 max-w-prose text-sm leading-relaxed wrap-anywhere text-muted">{resource.description}</p>
              )}
              {resource.reason && (
                <p className="mt-2 max-w-prose text-sm leading-relaxed wrap-anywhere">
                  <span className="font-semibold">{recommendations ? 'Why it matches' : 'Catalog evidence'}</span>
                  {' · '}{resource.reason}
                </p>
              )}
              <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
                <VisitWebsite resource={resource} className="button button-quiet -ml-2">Visit site</VisitWebsite>
                {selectable && (
                  <label className="flex min-h-11 cursor-pointer items-center gap-2 text-muted">
                    <input
                      aria-label={'Select ' + resource.name + ' for comparison'}
                      checked={selected}
                      className="size-4 accent-brand"
                      disabled={isPending || (selectionLimitReached && !selected)}
                      onChange={(event) => onSelection(resource.id, event.target.checked)}
                      type="checkbox"
                    />
                    Select to compare
                  </label>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
