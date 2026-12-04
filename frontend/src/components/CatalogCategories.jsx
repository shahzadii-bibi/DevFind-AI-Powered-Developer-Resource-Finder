import { NavLink } from 'react-router';
import Icon from './Icon.jsx';

const categoryClass = ({ isActive }) =>
  'block rounded-lg border py-2.5 pr-2 pl-3 text-sm leading-snug wrap-anywhere motion-safe:transition-colors ' + (
    isActive ? 'border-brand/15 bg-brand-light font-semibold text-brand-dark' : 'border-transparent text-muted hover:bg-field hover:text-ink'
  );

function CategoryLinks({ categories }) {
  return (
    <nav aria-label="Resource categories">
      <ul className="space-y-0.5">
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

export default function CatalogCategories({ activeName, categories, error, retry }) {
  const content = error ? (
    <div className="feedback-error">
      Categories are unavailable.{' '}
      <button className="text-link cursor-pointer" onClick={retry} type="button">Retry</button>
    </div>
  ) : <CategoryLinks categories={categories} />;

  return (
    <>
      <aside className="panel row-span-2 row-start-1 hidden self-start p-2 md:sticky md:top-24 md:col-start-1 md:block">
        <h2 className="flex items-center gap-2 px-3 pt-2 pb-3 text-sm font-semibold"><Icon name="layers" className="size-4 text-brand" />Categories</h2>
        {content}
      </aside>
      <details className="panel group md:hidden">
        <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-2xl px-3 py-2.5 text-sm [&::-webkit-details-marker]:hidden">
          <Icon name="layers" className="size-4 text-brand" />
          <span className="font-semibold">Categories</span>
          <span className="ml-auto min-w-0 text-right wrap-anywhere text-muted">{activeName}</span>
          <Icon name="chevron" className="size-4 motion-safe:transition-transform group-open:rotate-180" />
        </summary>
        <div className="border-t border-line p-2">{content}</div>
      </details>
    </>
  );
}
