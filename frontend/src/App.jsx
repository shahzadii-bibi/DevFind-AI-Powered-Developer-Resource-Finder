import { Link, NavLink, Outlet, useLocation } from 'react-router';
import Icon from './components/Icon.jsx';

function navStyle(active) {
  return 'inline-flex min-h-11 items-center whitespace-nowrap rounded-xl border px-2 text-xs font-semibold motion-safe:transition-colors sm:px-4 sm:text-sm ' + (active
    ? 'border-white bg-white text-brand-dark shadow-[0_1px_5px_#24376224]'
    : 'border-transparent text-muted hover:bg-white/75 hover:text-ink');
}

export default function App() {
  const { pathname } = useLocation();
  const atDirectory = pathname === '/';
  const inDirectory = pathname.startsWith('/categories/') || pathname.startsWith('/resources/');

  return (
    <>
      <a href="#main-content" className="button button-primary sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50">Skip to content</a>
      <header className="sticky top-0 z-20 mx-auto w-full max-w-[76rem] px-4 pt-3 sm:px-7 sm:pt-5 lg:px-10">
        <div className="glass flex flex-wrap items-center justify-between gap-x-2 gap-y-1 rounded-[1.15rem] p-1.5 min-[375px]:flex-nowrap sm:px-2">
          <Link className="flex min-h-11 items-center gap-1.5 rounded-xl px-1 text-lg font-bold tracking-[-0.065em] sm:gap-2 sm:text-xl" to="/">
            <span className="grid size-7 place-items-center rounded-lg bg-brand text-white shadow-[inset_0_1px_0_#ffffff57] sm:size-8">
              <Icon name="brand" className="size-4" />
            </span>
            DevFind
          </Link>
          <nav aria-label="Main navigation" className="flex gap-0.5 max-[374px]:w-full max-[374px]:justify-between sm:gap-1">
            <Link aria-current={atDirectory ? 'page' : inDirectory ? true : undefined} className={navStyle(atDirectory || inDirectory)} to="/">Directory</Link>
            <NavLink className={({ isActive }) => navStyle(isActive)} to="/chat">Ask DevFind</NavLink>
            <NavLink className={({ isActive }) => navStyle(isActive)} to="/admin">Admin</NavLink>
          </nav>
        </div>
      </header>
      <Outlet />
    </>
  );
}
