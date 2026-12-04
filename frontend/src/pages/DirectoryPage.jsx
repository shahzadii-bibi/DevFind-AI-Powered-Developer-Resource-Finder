import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import CatalogCategories from '../components/CatalogCategories.jsx';
import Icon from '../components/Icon.jsx';
import ResourceRow from '../components/ResourceRow.jsx';
import { useCatalogRequest } from '../hooks/useCatalogRequest.js';

const buttonClass = 'button button-secondary';

function SearchForm({ query, onSearch }) {
  const [error, setError] = useState(null);

  function submit(event) {
    event.preventDefault();
    const value = new FormData(event.currentTarget).get('q').trim();

    if (!value) {
      setError('Enter a search term.');
      return;
    }
    setError(null);
    onSearch(value);
  }

  return (
    <>
      <form className="flex min-w-0 items-stretch gap-2" role="search" onSubmit={submit}>
        <label className="sr-only" htmlFor="resource-search">Search resources</label>
        <div className="relative min-w-0 flex-1">
          <Icon name="search" className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted" />
          <input
            className="control h-full pl-10"
            id="resource-search"
            name="q"
            type="search"
            placeholder="Name, category, or keyword"
            defaultValue={query}
            maxLength={150}
          />
        </div>
        <button className="button button-primary px-4 sm:px-6" type="submit">
          Search
        </button>
      </form>
      {error && <p className="feedback-error mt-2" role="alert">{error}</p>}
    </>
  );
}

export default function DirectoryPage() {
  const { category } = useParams();
  const [search, setSearch] = useSearchParams();
  const categoryRequest = useCatalogRequest('/api/categories');
  const categories = categoryRequest.data?.categories ?? [];
  const title = categories.find((item) => item.slug === category)?.name ?? (category ? 'Category' : 'Developer resources');
  const query = search.get('q') ?? '';
  const sort = search.get('sort') ?? 'name-asc';
  const requestParams = new URLSearchParams();
  for (const [key, value] of search) {
    if (key === 'q' || key === 'page' || key === 'sort') {
      requestParams.append(key, value);
    }
  }

  if (category) {
    requestParams.set('category', category);
  }

  const { data, error, isLoading, retry } = useCatalogRequest('/api/resources?' + requestParams.toString());
  const pagination = data?.pagination;
  const totalPages = pagination ? Math.max(1, Math.ceil(pagination.total / pagination.pageSize)) : 1;

  let emptyMessage = category ? 'There are no resources in this category yet.' : 'The directory has no resources yet.';
  if (query) {
    emptyMessage = 'No resources match this search.';
  }
  if (pagination?.total) {
    emptyMessage = 'This page has no resources.';
  }

  function updateSearch(changes) {
    const next = new URLSearchParams(search);
    for (const [key, value] of Object.entries(changes)) {
      if (value === null) {
        next.delete(key);
      } else {
        next.set(key, value);
      }
    }
    setSearch(next);
  }

  return (
    <main id="main-content" tabIndex={-1} className="page-shell">
      <div className="mb-6 max-w-3xl sm:mb-9">
        <h1 className="page-title sm:text-[3.5rem]">{title}</h1>
        {!category && <p className="mt-3 text-base leading-relaxed text-muted sm:text-lg">Find tools, docs, and playgrounds for your next development task.</p>}
      </div>

      <div className="grid gap-4 md:grid-cols-[12.5rem_minmax(0,1fr)] md:gap-x-6 lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-x-8">
        <div className="min-w-0 md:col-start-2">
          <SearchForm key={query} query={query} onSearch={(q) => updateSearch({ q, page: null })} />
        </div>
        <CatalogCategories activeName={category ? title : 'All resources'} categories={categories} error={categoryRequest.error} retry={categoryRequest.retry} />
        <section className="min-w-0 md:col-start-2" aria-label="Resource results" aria-busy={isLoading}>
          <div className="mb-3 flex min-h-11 flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm wrap-anywhere text-muted">
              {pagination && <p className="font-semibold text-ink" role="status">{pagination.total} {pagination.total === 1 ? 'resource' : 'resources'}{query ? ' for “' + query + '”' : ''}</p>}
              {query && (
                <button className="text-link cursor-pointer" type="button" onClick={() => updateSearch({ q: null, page: null })}>
                  Clear search
                </button>
              )}
            </div>
            <label className="flex items-center gap-2 text-sm text-muted">
              Sort
              <select
                className="control min-h-11 cursor-pointer py-1.5"
                value={sort}
                onChange={(event) => updateSearch({ sort: event.target.value === 'name-asc' ? null : event.target.value, page: null })}
              >
                <option value="name-asc">Name A–Z</option>
                <option value="name-desc">Name Z–A</option>
              </select>
            </label>
          </div>

          {isLoading && <p className="panel px-5 py-8 text-sm text-muted" role="status">Loading resources…</p>}
          {error && (
            <div className="feedback-error">
              <p role="alert">{error}</p>
              <button className="text-link mt-3 cursor-pointer" type="button" onClick={retry}>Try again</button>
            </div>
          )}
          {data?.resources.length === 0 && (
            <div className="panel px-5 py-8 text-sm text-muted">
              <p>{emptyMessage}</p>
              {query && <Link className="text-link mt-2 inline-block" state={{ searchDraft: query }} to="/chat">Ask DevFind</Link>}
            </div>
          )}
          {data?.resources.length > 0 && (
            <ul className="panel divide-y divide-line">
              {data.resources.map((resource) => <ResourceRow key={resource.id} resource={resource} />)}
            </ul>
          )}
          {pagination && (totalPages > 1 || pagination.page > 1) && (
            <nav className="mt-5 flex flex-wrap items-center justify-between gap-3" aria-label="Resource pages">
              <button className={buttonClass} type="button" disabled={pagination.page === 1} onClick={() => updateSearch({ page: pagination.page - 1 })}>
                Previous
              </button>
              <p className="text-sm text-muted">Page {pagination.page} of {totalPages}</p>
              <button className={buttonClass} type="button" disabled={pagination.page >= totalPages} onClick={() => updateSearch({ page: pagination.page + 1 })}>
                Next
              </button>
            </nav>
          )}
        </section>
      </div>
    </main>
  );
}
