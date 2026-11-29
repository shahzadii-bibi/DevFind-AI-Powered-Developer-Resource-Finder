import { Link } from 'react-router';
import { VisitWebsite } from './ResourceRow.jsx';

export default function ChatResources({ reply, selectedIds, shownIds, isPending, onSelection }) {
  const recommendations = reply.kind === 'recommendations';
  const compare = reply.kind === 'compare';
  const label = reply.kind === 'fallback' ? 'Directory results' : compare ? 'Comparison' : 'Resources';

  return (
    <ul aria-label={label} className="mt-4 divide-y divide-line border-y border-line">
      {reply.resources.map((resource) => {
        const selectable = recommendations && shownIds.includes(resource.id);
        const selected = selectedIds.includes(resource.id);

        return (
          <li key={resource.id} className="py-4">
            <p className="font-mono text-xs text-muted">{resource.category.name}</p>
            <h3 className="mt-1 text-lg font-semibold tracking-tight">
              <Link className="hover:text-brand hover:underline" to={'/resources/' + resource.id}>{resource.name}</Link>
            </h3>
            {(!resource.reason || !resource.description.includes(resource.reason)) && (
              <p className="mt-2 max-w-prose text-sm leading-relaxed text-muted">{resource.description}</p>
            )}
            {resource.reason && (
              <p className="mt-2 max-w-prose text-sm leading-relaxed">
                <span className="font-semibold">{recommendations ? 'Why it matches' : 'Catalog evidence'}</span>
                {' · '}{resource.reason}
              </p>
            )}
            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
              <VisitWebsite resource={resource} className="font-medium text-brand hover:underline">Visit site</VisitWebsite>
              {selectable && (
                <label className="flex cursor-pointer items-center gap-2 text-muted">
                  <input
                    aria-label={'Select ' + resource.name + ' for comparison'}
                    checked={selected}
                    className="size-4 accent-brand"
                    disabled={isPending || (selectedIds.length >= 6 && !selected)}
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
  );
}
