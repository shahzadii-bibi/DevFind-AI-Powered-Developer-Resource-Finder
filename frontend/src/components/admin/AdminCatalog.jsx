import { useEffect, useRef, useState } from 'react';
import { requestAdmin } from '../../api/admin.js';
import AdminCatalogForm from './AdminCatalogForm.jsx';
import Icon from '../Icon.jsx';

const secondary = 'button button-secondary';
const primary = 'button button-primary';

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
    <section aria-label="Manage catalog" className="mt-6 sm:mt-8">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1 rounded-[0.9rem] border border-line bg-field p-1" role="group" aria-label="Catalog section">
          {['resources', 'categories'].map((item) => (
            <button
              aria-pressed={tab === item}
              className={'button ' + (tab === item ? 'border-line bg-white text-brand-dark shadow-sm' : 'button-quiet')}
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
          <Icon name="plus" /> Add {type}
        </button>
      </div>

      {notice && <p className="feedback-success my-4" role="status">{notice}</p>}
      {loadError && (
        <div className="mt-4">
          <p className="feedback-error" role="alert">{loadError}</p>
          <button className="text-link mt-2 cursor-pointer text-sm" onClick={reload} type="button">Try again</button>
        </div>
      )}
      {action && (
        <div className="panel my-4 p-4 sm:p-6" ref={actionPanel} tabIndex={-1}>
          {action.kind === 'delete' ? (
            <div className="rounded-xl bg-danger-light p-4 sm:p-5">
              <h2 className="mb-3 text-lg font-semibold wrap-anywhere">Delete {action.item.name}?</h2>
              <div className="flex flex-wrap gap-2">
                <button className="button button-danger" disabled={saving} onClick={() => applyAction()} type="button">Confirm deletion</button>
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
          {actionError && <p className="feedback-error mt-3" role="alert">{actionError}</p>}
        </div>
      )}

      {isLoading && <p className="panel p-5 text-sm text-muted" role="status">Loading catalog…</p>}
      {!isLoading && !loadError && (
        <>
          {items.length ? (
            <ul className="panel divide-y divide-line">
              {items.map((item) => (
                <li className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3 sm:px-5" key={item.id}>
                  <div className="min-w-0 flex-[1_1_13rem]">
                    <h2 className="font-semibold wrap-anywhere">{item.name}</h2>
                    <p className="mt-0.5 text-sm wrap-anywhere text-muted">
                      {categoryTab ? item.resourceCount + (item.resourceCount === 1 ? ' resource' : ' resources') : item.category.name}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-wrap gap-2">
                    <button className={secondary} disabled={saving} onClick={() => startAction({ kind: 'edit', type, item })} type="button">
                      {categoryTab ? 'Rename' : 'Edit'}<span className="sr-only"> {item.name}</span>
                    </button>
                    <button className="button button-quiet text-danger enabled:hover:bg-danger-light enabled:hover:text-danger" disabled={saving} onClick={() => startAction({ kind: 'delete', type, item })} type="button">
                      Delete<span className="sr-only"> {item.name}</span>
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          ) : <p className="panel p-5 text-sm text-muted">{categoryTab ? 'There are no categories.' : 'There are no resources on this page.'}</p>}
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
