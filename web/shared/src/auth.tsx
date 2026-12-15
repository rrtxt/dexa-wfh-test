import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router';
import { api, ApiError, setApiToken, setUnauthorizedHandler } from './api';
import type { AuthUser, LoginResponse, Role } from './types';

interface StoredSession {
  token: string;
  expiresAt: number;
  user: AuthUser;
}

type Status = 'loading' | 'signed-in' | 'signed-out';

interface AuthContextValue {
  status: Status;
  user: AuthUser | null;
  login(email: string, password: string): Promise<void>;
  logout(): void;
  /** Reloads the user, e.g. after a password change clears mustChangePassword. */
  refreshUser(): Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function readSession(key: string): StoredSession | null {
  try {
    const s = JSON.parse(localStorage.getItem(key) ?? 'null') as StoredSession | null;
    return s && s.expiresAt > Date.now() ? s : null;
  } catch {
    return null;
  }
}

function writeSession(key: string, session: StoredSession | null) {
  try {
    if (session) localStorage.setItem(key, JSON.stringify(session));
    else localStorage.removeItem(key);
  } catch {
    // Storage blocked (private mode): the session lasts until the tab closes.
  }
}

interface AuthProviderProps {
  /** Only accounts with this role may sign in to the app. */
  role: Role;
  storageKey: string;
  /** Shown when an account of the other role tries to sign in. */
  wrongRoleMessage: string;
  /** Runs on every sign-out, e.g. to drop cached data before the next user signs in. */
  onSignOut?(): void;
  children: ReactNode;
}

export function AuthProvider({ role, storageKey, wrongRoleMessage, onSignOut, children }: AuthProviderProps) {
  const [session, setSession] = useState<StoredSession | null>(() => readSession(storageKey));
  const [status, setStatus] = useState<Status>(() => (session ? 'loading' : 'signed-out'));

  const save = useCallback((next: StoredSession | null) => {
    setApiToken(next?.token ?? null);
    writeSession(storageKey, next);
    setSession(next);
    setStatus(next ? 'signed-in' : 'signed-out');
  }, [storageKey]);

  const onSignOutRef = useRef(onSignOut);
  onSignOutRef.current = onSignOut;
  const logout = useCallback(() => {
    save(null);
    onSignOutRef.current?.();
  }, [save]);

  // Confirm a stored token on load: the account may have been deactivated since.
  useEffect(() => {
    setUnauthorizedHandler(logout);
    const stored = readSession(storageKey);
    if (!stored) return;
    setApiToken(stored.token);
    api<AuthUser>('/auth/me')
      .then((user) => save({ ...stored, user }))
      .catch((e) => {
        if (e instanceof ApiError && e.status === 401) logout();
        else setStatus('signed-in'); // offline: keep the stored session
      });
  }, [storageKey, save, logout]);

  // Sign out when the token expires.
  useEffect(() => {
    if (!session) return;
    const t = setTimeout(logout, Math.max(0, session.expiresAt - Date.now()));
    return () => clearTimeout(t);
  }, [session, logout]);

  const login = useCallback(async (email: string, password: string) => {
    const res = await api<LoginResponse>('/auth/login', { method: 'POST', body: { email, password } });
    if (res.user.role !== role) throw new ApiError(403, [wrongRoleMessage]);
    save({ token: res.accessToken, expiresAt: Date.now() + res.expiresIn * 1000, user: res.user });
  }, [role, wrongRoleMessage, save]);

  const refreshUser = useCallback(async () => {
    if (!session) return;
    const user = await api<AuthUser>('/auth/me');
    save({ ...session, user });
  }, [session, save]);

  const value = useMemo<AuthContextValue>(
    () => ({ status, user: session?.user ?? null, login, logout, refreshUser }),
    [status, session, login, logout, refreshUser],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}

/** Signed-in users only; users who still have the password HR gave them are sent to change it first. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { status, user } = useAuth();
  const location = useLocation();

  if (status === 'loading') return <div className="page-loading">Loading</div>;
  if (status === 'signed-out' || !user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (user.mustChangePassword && location.pathname !== '/change-password') return <Navigate to="/change-password" replace />;
  return <>{children}</>;
}
