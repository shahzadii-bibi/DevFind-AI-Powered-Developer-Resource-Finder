import { NavLink } from 'react-router';

const categoryClass = ({ isActive }) =>
  'block rounded-sm px-3 py-2 text-sm leading-snug ' + (
    isActive ? 'bg-brand-light font-semibold text-brand' : 'text-muted hover:bg-field hover:text-ink'
  );

function CategoryLinks({ categories }) {
  return (
    <nav aria-label="Resource categories">
      <ul className="space-y-1">
        <li><NavLink to="/" end className={categoryClass}>All resources</NavLink></li>
        {categories.map((category) => (
          <li key={category.slug}>
            <NavLink to={'/categories/' + category.slug} className={categoryClass}>{category.name}</NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export default function CatalogCategories({ categories, error, retry }) {
  const content = error ? (
    <div className="px-3 py-2 text-sm text-muted">
      Categories are unavailable.{' '}
      <button className="cursor-pointer text-brand underline" onClick={retry} type="button">Retry</button>
    </div>
  ) : <CategoryLinks categories={categories} />;

  return (
    <>
      <aside className="hidden lg:block">
        <h2 className="mb-3 px-3 font-mono text-xs font-medium text-muted">Categories</h2>
        {content}
      </aside>
      <details className="border-y border-line py-2 lg:hidden">
        <summary className="cursor-pointer px-3 py-2 text-sm font-semibold">Categories</summary>
        <div className="pb-1">{content}</div>
      </details>
    </>
  );
}
