import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router';
import { api, ApiError, setApiTokens, setTokenPersistence, setUnauthorizedHandler } from './api';
import type { Tokens } from './api';
import type { AuthUser, LoginResponse, Role } from './types';

interface StoredSession extends Tokens {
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
    return s?.accessToken && s.refreshToken && s.user ? s : null;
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
  const sessionRef = useRef(session);

  const save = useCallback((next: StoredSession | null) => {
    sessionRef.current = next;
    setApiTokens(next && { accessToken: next.accessToken, refreshToken: next.refreshToken });
    writeSession(storageKey, next);
    setSession(next);
    setStatus(next ? 'signed-in' : 'signed-out');
  }, [storageKey]);

  const onSignOutRef = useRef(onSignOut);
  onSignOutRef.current = onSignOut;
  const endSession = useCallback(() => {
    save(null);
    onSignOutRef.current?.();
  }, [save]);

  const logout = useCallback(() => {
    const refreshToken = sessionRef.current?.refreshToken;
    if (refreshToken) void api('/auth/logout', { method: 'POST', body: { refreshToken } }).catch(() => {});
    endSession();
  }, [endSession]);

  // Confirm a stored session on load: the account may have been deactivated since.
  useEffect(() => {
    setUnauthorizedHandler(endSession);
    setTokenPersistence({
      lockName: `${storageKey}.refresh`,
      load: () => readSession(storageKey),
      save: (tokens) => {
        const current = sessionRef.current;
        if (current) save({ ...current, ...tokens });
      },
    });
    const stored = readSession(storageKey);
    if (stored) {
      setApiTokens(stored);
      api<AuthUser>('/auth/me')
        .then((user) => save({ ...(sessionRef.current ?? stored), user }))
        .catch((e) => {
          if (e instanceof ApiError && e.status === 401) endSession();
          else setStatus('signed-in'); // offline: keep the stored session
        });
    }
    return () => setTokenPersistence(null);
  }, [storageKey, save, endSession]);

  // Keep tabs in sync.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== storageKey) return;
      const next = readSession(storageKey);
      if (!next) {
        if (sessionRef.current) endSession();
        return;
      }
      sessionRef.current = next;
      setApiTokens(next);
      setSession(next);
      setStatus('signed-in');
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [storageKey, endSession]);

  const login = useCallback(async (email: string, password: string) => {
    const res = await api<LoginResponse>('/auth/login', { method: 'POST', body: { email, password } });
    if (res.user.role !== role) {
      void api('/auth/logout', { method: 'POST', body: { refreshToken: res.refreshToken } }).catch(() => {});
      throw new ApiError(403, [wrongRoleMessage]);
    }
    save({ accessToken: res.accessToken, refreshToken: res.refreshToken, user: res.user });
  }, [role, wrongRoleMessage, save]);

  const refreshUser = useCallback(async () => {
    if (!sessionRef.current) return;
    const user = await api<AuthUser>('/auth/me');
    if (sessionRef.current) save({ ...sessionRef.current, user });
  }, [save]);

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
