import type { ReactNode } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { AccountIcon, HistoryIcon, JobsIcon } from './Icons';

export function AppShell({ children }: { children?: ReactNode }) {
  return (
    <div className="app">
      <main>{children ?? <Outlet />}</main>
      <BottomNav />
    </div>
  );
}

const tabs = [
  { to: '/jobs', label: 'Jobs', Icon: JobsIcon },
  { to: '/history', label: 'History', Icon: HistoryIcon },
  { to: '/account', label: 'Account', Icon: AccountIcon },
];

function BottomNav() {
  return (
    <nav className="bottom-nav" aria-label="Main">
      {tabs.map(({ to, label, Icon }) => (
        <NavLink key={to} to={to} className={({ isActive }) => `bottom-nav__item${isActive ? ' active' : ''}`}>
          <Icon />
          {label}
        </NavLink>
      ))}
    </nav>
  );
}

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  /** Show the round back button. Pass a path, or `true` to go back in history. */
  back?: string | true;
  right?: ReactNode;
}

export function PageHeader({ title, subtitle, back, right }: PageHeaderProps) {
  const navigate = useNavigate();
  return (
    <header className="page-header">
      {back && (
        <button
          type="button"
          className="back-btn"
          aria-label="Back"
          onClick={() => (back === true ? navigate(-1) : navigate(back))}
        >
          ‹
        </button>
      )}
      <div className="page-header__titles" style={{ flex: 1 }}>
        <h1 className="page-header__title">{title}</h1>
        {subtitle && <p className="page-header__subtitle">{subtitle}</p>}
      </div>
      {right}
    </header>
  );
}
