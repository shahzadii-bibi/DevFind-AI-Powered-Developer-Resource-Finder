import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import CatalogCategories from '../components/CatalogCategories.jsx';
import ResourceRow from '../components/ResourceRow.jsx';
import { useCatalogRequest } from '../hooks/useCatalogRequest.js';

const buttonClass = 'cursor-pointer rounded-sm border border-line px-3 py-2 text-sm font-medium hover:bg-field disabled:cursor-default disabled:opacity-45 disabled:hover:bg-paper';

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
      <form className="flex items-stretch gap-2" role="search" onSubmit={submit}>
        <label className="sr-only" htmlFor="resource-search">Search resources</label>
        <input
          className="min-w-0 flex-1 rounded-sm border border-line bg-white px-3 py-2.5 text-sm placeholder:text-muted"
          id="resource-search"
          name="q"
          type="search"
          placeholder="Name, category, or keyword"
          defaultValue={query}
          maxLength={150}
        />
        <button className="cursor-pointer rounded-sm bg-brand px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand/90" type="submit">
          Search
        </button>
      </form>
      {error && <p className="mt-2 text-sm text-muted" role="alert">{error}</p>}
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
    <main className="mx-auto max-w-7xl px-5 pb-16 pt-10 sm:px-9 sm:pt-14">
      <div className="mb-8 max-w-3xl lg:mb-12">
        <h1 className="text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">{title}</h1>
        {!category && <p className="mt-3 text-base leading-relaxed text-muted">Browse tools and references for software development.</p>}
      </div>

      <div className="grid gap-6 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-12">
        <CatalogCategories categories={categories} error={categoryRequest.error} retry={categoryRequest.retry} />
        <section aria-label="Resource results" aria-busy={isLoading}>
          <SearchForm key={query} query={query} onSearch={(q) => updateSearch({ q, page: null })} />

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
              {pagination && <p role="status">{pagination.total} {pagination.total === 1 ? 'resource' : 'resources'}{query ? ' for “' + query + '”' : ''}</p>}
              {query && (
                <button className="cursor-pointer font-medium text-brand underline" type="button" onClick={() => updateSearch({ q: null, page: null })}>
                  Clear search
                </button>
              )}
            </div>
            <label className="flex items-center gap-2 text-sm text-muted">
              Sort
              <select
                className="cursor-pointer rounded-sm border border-line bg-paper px-2 py-1.5 text-ink"
                value={sort}
                onChange={(event) => updateSearch({ sort: event.target.value === 'name-asc' ? null : event.target.value, page: null })}
              >
                <option value="name-asc">Name A–Z</option>
                <option value="name-desc">Name Z–A</option>
              </select>
            </label>
          </div>

          {isLoading && <p className="py-8 text-sm text-muted" role="status">Loading resources…</p>}
          {error && (
            <div className="py-8 text-sm">
              <p className="text-muted" role="alert">{error}</p>
              <button className="mt-3 cursor-pointer text-brand underline" type="button" onClick={retry}>Try again</button>
            </div>
          )}
          {data?.resources.length === 0 && (
            <div className="py-8 text-sm text-muted">
              <p>{emptyMessage}</p>
              {query && <Link className="mt-2 inline-block font-medium text-brand underline" to="/chat">Ask DevFind</Link>}
            </div>
          )}
          {data?.resources.length > 0 && (
            <ul className="divide-y divide-line border-b border-line">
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
