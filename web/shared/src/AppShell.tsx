import type { ReactNode } from 'react';
import { NavLink, Outlet } from 'react-router';
import { useAuth } from './auth';

interface AppShellProps {
  appName: string;
  nav: { to: string; label: string; end?: boolean }[];
  /** Shown next to Sign out; defaults to the account email. */
  userLabel?: ReactNode;
}

export function AppShell({ appName, nav, userLabel }: AppShellProps) {
  const { user, logout } = useAuth();
  return (
    <div className="shell">
      <header className="topbar">
        <div className="topbar-inner">
          <span className="brand">{appName}</span>
          <nav className="topnav" aria-label="Main">
            {nav.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.end}>
                {item.label}
              </NavLink>
            ))}
          </nav>
          <div className="topbar-user">
            <span className="muted truncate">{userLabel ?? user?.email}</span>
            <button type="button" className="link-btn" onClick={logout}>
              Sign out
            </button>
          </div>
        </div>
      </header>
      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}

export function PageHeader({ title, description, actions }: { title: string; description?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="page-header">
      <div>
        <h1>{title}</h1>
        {description && <p className="muted">{description}</p>}
      </div>
      {actions && <div className="page-actions">{actions}</div>}
    </div>
  );
}
