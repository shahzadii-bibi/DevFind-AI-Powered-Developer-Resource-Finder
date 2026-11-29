import { Link, Outlet } from 'react-router';

export default function App() {
  return (
    <>
      <header className="border-b border-line bg-paper">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-9">
          <Link className="text-xl font-bold tracking-tight text-ink" to="/">DevFind</Link>
          <nav aria-label="Main navigation">
            <Link className="text-sm font-medium text-muted hover:text-brand" to="/">Directory</Link>
          </nav>
        </div>
      </header>
      <Outlet />
    </>
  );
}
