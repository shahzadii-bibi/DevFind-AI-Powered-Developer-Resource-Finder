import { Link, useParams } from 'react-router';
import { ResourceTags, VisitWebsite } from '../components/ResourceRow.jsx';
import { useCatalogRequest } from '../hooks/useCatalogRequest.js';

export default function ResourcePage() {
  const { id } = useParams();
  const { data, error, isLoading, retry } = useCatalogRequest('/api/resources/' + encodeURIComponent(id));
  const resource = data?.resource;

  return (
    <main id="main-content" tabIndex={-1} className="page-shell">
      <Link className="text-link text-sm" to="/">← Directory</Link>
      {isLoading && <p className="mt-8 text-muted" role="status">Loading resource…</p>}
      {error && (
        <div className="feedback-error mt-8">
          <p role="alert">{error}</p>
          <button className="text-link mt-3 cursor-pointer" onClick={retry} type="button">Try again</button>
        </div>
      )}
      {resource && (
        <article className="panel mt-5 max-w-3xl p-5 sm:p-9">
          <Link className="category-label underline-offset-4 hover:underline" to={'/categories/' + resource.category.slug}>
            {resource.category.name}
          </Link>
          <h1 className="page-title mt-4">{resource.name}</h1>
          <p className="mt-4 max-w-prose text-lg leading-relaxed wrap-anywhere text-muted">{resource.description}</p>
          {resource.tags.length > 0 && <div className="mt-5"><ResourceTags tags={resource.tags} /></div>}
          <VisitWebsite resource={resource} className="button button-primary mt-7 max-w-full text-left wrap-anywhere">
            <span className="min-w-0">{resource.url}</span>
          </VisitWebsite>
        </article>
      )}
    </main>
  );
}
