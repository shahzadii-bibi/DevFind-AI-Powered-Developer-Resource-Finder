import { Link } from 'react-router';

export function VisitWebsite({ resource, children, className = '' }) {
  return (
    <a
      className={className}
      href={resource.url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={'Visit ' + resource.name + ' (opens in a new tab)'}
    >
      {children} <span aria-hidden="true">↗︎</span>
    </a>
  );
}

export default function ResourceRow({ resource }) {
  return (
    <li className="grid gap-3 py-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:gap-6">
      <div className="min-w-0">
        <p className="mb-1 font-mono text-xs text-muted">{resource.category.name}</p>
        <h2 className="text-xl font-semibold tracking-tight">
          <Link className="hover:text-brand hover:underline" to={'/resources/' + resource.id}>{resource.name}</Link>
        </h2>
        <p className="mt-2 max-w-prose text-sm leading-relaxed text-muted">{resource.description}</p>
        <ul aria-label="Tags" className="mt-3 flex flex-wrap gap-x-4 gap-y-1 font-mono text-xs text-muted">
          {resource.tags.map((tag) => <li key={tag}>{tag}</li>)}
        </ul>
      </div>
      <VisitWebsite resource={resource} className="w-fit self-start text-sm font-medium text-brand hover:underline sm:mt-5">
        Visit site
      </VisitWebsite>
    </li>
  );
}
