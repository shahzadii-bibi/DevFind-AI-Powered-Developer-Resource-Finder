import { useEffect, useRef, useState } from 'react';
import { requestAdmin } from '../../api/admin.js';
import AdminCatalogForm from './AdminCatalogForm.jsx';

const secondary = 'cursor-pointer rounded-sm border border-line px-3 py-2 text-sm font-medium hover:bg-field disabled:cursor-default disabled:opacity-45';
const primary = 'cursor-pointer rounded-sm bg-brand px-3 py-2 text-sm font-semibold text-white hover:bg-brand/90 disabled:opacity-45';

export default function AdminCatalog({ onSessionExpired }) {
  const [tab, setTab] = useState('resources');
  const [page, setPage] = useState(1);
  const [version, setVersion] = useState(0);
  const [catalog, setCatalog] = useState(null);
  const [action, setAction] = useState(null);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [actionError, setActionError] = useState('');
  const [notice, setNotice] = useState('');
  const actionPanel = useRef(null);
  const isLoading = !loadError && (catalog?.page !== page || catalog.version !== version);

  useEffect(() => {
    const controller = new AbortController();
    requestAdmin('/catalog?page=' + page, { signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted) {
          setCatalog({ data, page, version });
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          if (error.status === 401) {
            onSessionExpired();
          } else {
            setLoadError(error.message);
          }
        }
      });
    return () => controller.abort();
  }, [page, version, onSessionExpired]);

  useEffect(() => {
    if (action) {
      actionPanel.current?.focus();
    }
  }, [action]);

  function startAction(next) {
    setNotice('');
    setActionError('');
    setAction(next);
  }

  function selectTab(next) {
    setTab(next);
    startAction(null);
  }

  function goToPage(next) {
    setLoadError('');
    setPage(next);
  }

  function reload() {
    setLoadError('');
    setVersion((previous) => previous + 1);
  }

  async function applyAction(data) {
    const { type, item, kind } = action;
    const collection = type === 'resource' ? 'resources' : 'categories';
    const path = '/' + collection + (item ? '/' + item.id : '');
    const method = kind === 'delete' ? 'DELETE' : item ? 'PATCH' : 'POST';
    setSaving(true);
    setActionError('');

    try {
      await requestAdmin(path, { method, data });
      startAction(null);
      setNotice(type[0].toUpperCase() + type.slice(1) + (kind === 'delete' ? ' deleted.' : ' saved.'));
      if (kind === 'delete' && type === 'resource' && page > 1 && catalog.data.resources.length === 1) {
        goToPage(page - 1);
      }
      reload();
    } catch (error) {
      if (error.status === 401) {
        onSessionExpired();
      } else {
        setActionError(error.message);
      }
    } finally {
      setSaving(false);
    }
  }

  const data = catalog?.data;
  const categoryTab = tab === 'categories';
  const items = categoryTab ? (data?.categories ?? []) : (data?.resources ?? []);
  const type = categoryTab ? 'category' : 'resource';
  const totalPages = data ? Math.max(1, Math.ceil(data.pagination.total / data.pagination.pageSize)) : 1;

  return (
    <section aria-label="Manage catalog" className="mt-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
        <div className="flex flex-wrap gap-2" aria-label="Catalog section">
          {['resources', 'categories'].map((item) => (
            <button
              aria-pressed={tab === item}
              className={secondary + (tab === item ? ' bg-brand-light text-brand' : '')}
              disabled={saving}
              key={item}
              onClick={() => selectTab(item)}
              type="button"
            >
              {item === 'resources' ? 'Resources' : 'Categories'}
            </button>
          ))}
        </div>
        <button
          className={primary}
          disabled={saving || isLoading || !!loadError || (!categoryTab && !data?.categories.length)}
          onClick={() => startAction({ kind: 'edit', type, item: null })}
          type="button"
        >
          Add {type}
        </button>
      </div>

      {notice && <p className="mt-3 text-sm font-medium text-brand" role="status">{notice}</p>}
      {loadError && (
        <div className="mt-4">
          <p className="text-sm text-muted" role="alert">{loadError}</p>
          <button className="mt-2 cursor-pointer text-sm text-brand underline" onClick={reload} type="button">Try again</button>
        </div>
      )}
      {action && (
        <div className="mt-4" ref={actionPanel} tabIndex={-1}>
          {action.kind === 'delete' ? (
            <div className="border-y border-line py-4">
              <h2 className="mb-3 text-lg font-semibold">Delete {action.item.name}?</h2>
              <div className="flex flex-wrap gap-2">
                <button className={primary} disabled={saving} onClick={() => applyAction()} type="button">Confirm deletion</button>
                <button className={secondary} disabled={saving} onClick={() => startAction(null)} type="button">Cancel</button>
              </div>
            </div>
          ) : (
            <AdminCatalogForm
              categories={data.categories}
              item={action.item}
              key={action.type + ':' + (action.item?.id ?? 'new')}
              onCancel={() => startAction(null)}
              onSave={applyAction}
              saving={saving}
              type={action.type}
            />
          )}
          {actionError && <p className="mt-3 text-sm text-muted" role="alert">{actionError}</p>}
        </div>
      )}

      {isLoading && <p className="py-4 text-sm text-muted" role="status">Loading catalog…</p>}
      {!isLoading && !loadError && (
        <>
          {items.length ? (
            <ul className="divide-y divide-line border-b border-line">
              {items.map((item) => (
                <li className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between" key={item.id}>
                  <div className="min-w-0">
                    <h2 className="break-words font-semibold">{item.name}</h2>
                    <p className="mt-0.5 text-sm text-muted">
                      {categoryTab ? item.resourceCount + (item.resourceCount === 1 ? ' resource' : ' resources') : item.category.name}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-wrap gap-2">
                    <button className={secondary} disabled={saving} onClick={() => startAction({ kind: 'edit', type, item })} type="button">
                      {categoryTab ? 'Rename' : 'Edit'}<span className="sr-only"> {item.name}</span>
                    </button>
                    <button className={secondary} disabled={saving} onClick={() => startAction({ kind: 'delete', type, item })} type="button">
                      Delete<span className="sr-only"> {item.name}</span>
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          ) : <p className="py-4 text-sm text-muted">{categoryTab ? 'There are no categories.' : 'There are no resources on this page.'}</p>}
          {!categoryTab && (totalPages > 1 || page > 1) && (
            <nav aria-label="Catalog pages" className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <button className={secondary} disabled={page <= 1} onClick={() => goToPage(page - 1)} type="button">Previous</button>
              <span className="text-sm text-muted">Page {page} of {totalPages}</span>
              <button className={secondary} disabled={page >= totalPages} onClick={() => goToPage(page + 1)} type="button">Next</button>
            </nav>
          )}
        </>
      )}
    </section>
  );
}
