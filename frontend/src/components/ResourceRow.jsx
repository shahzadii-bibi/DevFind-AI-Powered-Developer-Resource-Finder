import { Link } from 'react-router';
import Icon from './Icon.jsx';

export function VisitWebsite({ resource, children, className = '' }) {
  return (
    <a
      className={className}
      href={resource.url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={'Visit ' + resource.name + ' (opens in a new tab)'}
    >
      {children}<Icon name="arrowUpRight" />
    </a>
  );
}

export function ResourceTags({ tags }) {
  return (
    <ul aria-label="Tags" className="flex flex-wrap gap-1.5">
      {tags.map((tag) => <li className="tag" key={tag}>{tag}</li>)}
    </ul>
  );
}

export default function ResourceRow({ resource }) {
  return (
    <li className="grid gap-3 px-4 py-4 first:rounded-t-2xl last:rounded-b-2xl focus-within:bg-[#f8faff] hover:bg-[#f8faff] motion-safe:transition-colors sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start sm:gap-5 sm:px-6 sm:py-5">
      <div className="min-w-0">
        <h2 className="text-xl leading-tight font-semibold tracking-[-0.035em] wrap-anywhere">
          <Link className="underline-offset-4 hover:text-brand hover:underline" to={'/resources/' + resource.id}>{resource.name}</Link>
        </h2>
        <p className="mt-1.5 max-w-prose text-sm leading-relaxed wrap-anywhere text-muted">{resource.description}</p>
        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
          <span className="category-label">{resource.category.name}</span>
          {resource.tags.length > 0 && <ResourceTags tags={resource.tags} />}
        </div>
      </div>
      <VisitWebsite resource={resource} className="button button-quiet w-fit -ml-2 sm:-mr-2 sm:ml-0">
        Visit site
      </VisitWebsite>
    </li>
  );
}
