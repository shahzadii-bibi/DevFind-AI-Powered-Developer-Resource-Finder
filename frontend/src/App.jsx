import { Link, NavLink, Outlet } from 'react-router';

const navClass = ({ isActive }) =>
  'text-sm font-medium hover:text-brand ' + (isActive ? 'text-brand underline underline-offset-4' : 'text-muted');

export default function App() {
  return (
    <>
      <header className="border-b border-line bg-paper">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-9">
          <Link className="text-xl font-bold tracking-tight text-ink" to="/">DevFind</Link>
          <nav aria-label="Main navigation" className="flex items-center gap-3 sm:gap-5">
            <NavLink end className={navClass} to="/">Directory</NavLink>
            <NavLink className={navClass} to="/chat">Ask DevFind</NavLink>
            <NavLink className={navClass} to="/admin">Admin</NavLink>
          </nav>
        </div>
      </header>
      <Outlet />
    </>
  );
}
