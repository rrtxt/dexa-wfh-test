import type { ReactElement } from 'react';
import { render } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from '../shared/src/auth';
import type { AuthUser, Role } from '../shared/src/types';

export const STORAGE_KEY = 'test.session';

export const employeeUser: AuthUser = { id: 2, employeeId: 7, email: 'budi@company.com', role: 'EMPLOYEE', mustChangePassword: false };
export const adminUser: AuthUser = { id: 1, employeeId: 1, email: 'hr@company.com', role: 'ADMIN', mustChangePassword: false };

export interface MockRequest {
  method: string;
  path: string;
  query: URLSearchParams;
  headers: Record<string, string>;
  /** Parsed JSON, the FormData as sent, or undefined. */
  body: unknown;
}

export interface MockReply {
  status?: number;
  body?: unknown;
}

/** Keyed by "METHOD /path" (no query string). A function sees the request and can answer differently each time. */
export type MockRoutes = Record<string, MockReply | ((req: MockRequest) => MockReply)>;

function parseBody(body: RequestInit['body']): unknown {
  if (body === undefined || body === null) return undefined;
  if (typeof body !== 'string') return body;
  try {
    return JSON.parse(body);
  } catch {
    return body;
  }
}

/** Stubs fetch with canned replies. Unknown routes answer 404, so a missing mock shows up as an error, not a hang. */
export function mockApi(routes: MockRoutes) {
  const calls: MockRequest[] = [];
  const fetchMock = vi.fn(async (input: string, init: RequestInit = {}) => {
    const url = new URL(input);
    const req: MockRequest = {
      method: init.method ?? 'GET',
      path: url.pathname,
      query: url.searchParams,
      headers: (init.headers as Record<string, string> | undefined) ?? {},
      body: parseBody(init.body),
    };
    calls.push(req);

    const route = routes[`${req.method} ${req.path}`];
    const reply = typeof route === 'function' ? route(req) : route ?? { status: 404, body: { statusCode: 404, message: `No mock for ${req.method} ${req.path}` } };
    const status = reply.status ?? 200;
    if (status === 204 || reply.body === undefined) return new Response(null, { status });
    return new Response(JSON.stringify(reply.body), { status, headers: { 'Content-Type': 'application/json' } });
  });
  vi.stubGlobal('fetch', fetchMock);
  return { fetchMock, calls };
}

interface RenderPageOptions {
  /** The route the page is mounted at, and the starting URL. */
  path: string;
  /** Stored as a signed-in session before rendering. */
  user?: AuthUser;
  /** The role the app accepts; defaults to the user's role. */
  role?: Role;
}

/** Renders a page inside the providers the apps use, with stand-ins for the login and change-password routes. */
export function renderPage(ui: ReactElement, { path, user, role }: RenderPageOptions) {
  if (user) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ accessToken: 'test-access', refreshToken: 'test-refresh', user }));
  }
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[path]}>
        <AuthProvider role={role ?? user?.role ?? 'EMPLOYEE'} storageKey={STORAGE_KEY} wrongRoleMessage="Wrong app">
          <Routes>
            <Route path={path} element={ui} />
            {path !== '/login' && <Route path="/login" element={<p>Login page</p>} />}
            {path !== '/change-password' && <Route path="/change-password" element={<p>Change password page</p>} />}
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}
