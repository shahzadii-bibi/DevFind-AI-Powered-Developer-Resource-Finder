import { Link, useParams } from 'react-router';
import { VisitWebsite } from '../components/ResourceRow.jsx';
import { useCatalogRequest } from '../hooks/useCatalogRequest.js';

export default function ResourcePage() {
  const { id } = useParams();
  const { data, error, isLoading, retry } = useCatalogRequest('/api/resources/' + encodeURIComponent(id));
  const resource = data?.resource;

  return (
    <main className="mx-auto max-w-7xl px-5 pb-16 pt-10 sm:px-9 sm:pt-14">
      <Link className="text-sm font-medium text-brand hover:underline" to="/">← Directory</Link>
      {isLoading && <p className="mt-8 text-muted" role="status">Loading resource…</p>}
      {error && (
        <div className="mt-8">
          <p className="text-muted" role="alert">{error}</p>
          <button className="mt-3 cursor-pointer text-brand underline" onClick={retry} type="button">Try again</button>
        </div>
      )}
      {resource && (
        <article className="mt-8 max-w-3xl border-y border-line py-7 sm:py-9">
          <Link className="font-mono text-sm text-brand hover:underline" to={'/categories/' + resource.category.slug}>
            {resource.category.name}
          </Link>
          <h1 className="mt-3 text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">{resource.name}</h1>
          <p className="mt-4 max-w-prose text-lg leading-relaxed text-muted">{resource.description}</p>
          <ul aria-label="Tags" className="mt-5 flex flex-wrap gap-x-4 gap-y-1 font-mono text-sm text-muted">
            {resource.tags.map((tag) => <li key={tag}>{tag}</li>)}
          </ul>
          <VisitWebsite resource={resource} className="mt-7 block w-fit max-w-full text-sm font-medium break-all text-brand underline">
            {resource.url}
          </VisitWebsite>
        </article>
      )}
    </main>
  );
}
