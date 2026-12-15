import { api, ApiError, setApiTokens, setTokenPersistence, setUnauthorizedHandler, toQueryString } from './api';
import type { Tokens } from './api';
import { mockApi } from '../../test/render';

describe('api', () => {
  afterEach(() => {
    setApiTokens(null);
    setTokenPersistence(null);
    setUnauthorizedHandler(() => {});
  });

  it('sends the bearer token and JSON body', async () => {
    const { fetchMock } = mockApi({ 'POST /things': { status: 201, body: { id: 1 } } });
    setApiTokens({ accessToken: 'abc', refreshToken: 'r' });

    await expect(api('/things', { method: 'POST', body: { name: 'x' } })).resolves.toEqual({ id: 1 });

    const init = fetchMock.mock.calls[0][1] as RequestInit;
    expect(init.headers).toMatchObject({ Authorization: 'Bearer abc', 'Content-Type': 'application/json' });
    expect(init.body).toBe('{"name":"x"}');
  });

  it('sends FormData as-is so the browser sets the multipart boundary', async () => {
    const { fetchMock } = mockApi({ 'POST /upload': { status: 201, body: {} } });
    const form = new FormData();

    await api('/upload', { method: 'POST', body: form });

    const init = fetchMock.mock.calls[0][1] as RequestInit;
    expect(init.body).toBe(form);
    expect(init.headers).not.toHaveProperty('Content-Type');
  });

  it('turns a list of validation messages into field errors', async () => {
    mockApi({ 'POST /employees': { status: 400, body: { statusCode: 400, message: ['email: Invalid email address', 'nip: Too long'] } } });

    const error = await api<never>('/employees', { method: 'POST', body: {} }).catch((e: ApiError) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(400);
    expect(error.fieldErrors()).toEqual({ email: 'Invalid email address', nip: 'Too long' });
  });

  it('signs out when the session cannot be renewed, but not on a failed login', async () => {
    const { calls } = mockApi({
      'GET /auth/me': { status: 401, body: { message: 'Unauthorized' } },
      'POST /auth/login': { status: 401, body: { message: 'Invalid email or password' } },
      'POST /auth/refresh': { status: 401, body: { message: 'Refresh token reused' } },
    });
    const onUnauthorized = vi.fn();
    setUnauthorizedHandler(onUnauthorized);

    await expect(api('/auth/login', { method: 'POST', body: {} })).rejects.toThrow('Invalid email or password');
    expect(onUnauthorized).not.toHaveBeenCalled();
    expect(calls.map((c) => c.path)).not.toContain('/auth/refresh');

    setApiTokens({ accessToken: 'expired', refreshToken: 'spent' });
    await expect(api('/auth/me')).rejects.toThrow('Unauthorized');
    expect(onUnauthorized).toHaveBeenCalledOnce();
    expect(calls.find((c) => c.path === '/auth/refresh')?.body).toEqual({ refreshToken: 'spent' });
  });

  describe('expired access token', () => {
    const authOf = (call: unknown[]) => ((call[1] as RequestInit).headers as Record<string, string>).Authorization;

    /** GET /things answers 401 to the old access token and 200 to the renewed one. */
    function mockExpiry(refresh: { status?: number; body?: unknown } = { body: { accessToken: 'a2', refreshToken: 'r2', expiresIn: 900 } }) {
      const fetchMock = vi.fn(async (input: string, init: RequestInit = {}) => {
        const path = new URL(input).pathname;
        if (path === '/auth/refresh') {
          return new Response(JSON.stringify(refresh.body ?? {}), { status: refresh.status ?? 200 });
        }
        const auth = (init.headers as Record<string, string>).Authorization;
        return auth === 'Bearer a2'
          ? new Response(JSON.stringify({ ok: true }), { status: 200 })
          : new Response(JSON.stringify({ message: 'Unauthorized' }), { status: 401 });
      });
      vi.stubGlobal('fetch', fetchMock);
      return fetchMock;
    }

    function persistence(stored: Tokens | null = null) {
      return { lockName: 'test', load: vi.fn(() => stored), save: vi.fn() };
    }

    it('renews it, saves the new pair and repeats the request', async () => {
      const fetchMock = mockExpiry();
      const store = persistence();
      setTokenPersistence(store);
      setApiTokens({ accessToken: 'a1', refreshToken: 'r1' });

      await expect(api('/things')).resolves.toEqual({ ok: true });

      expect(fetchMock.mock.calls.map(authOf)).toEqual(['Bearer a1', undefined, 'Bearer a2']);
      expect(store.save).toHaveBeenCalledWith({ accessToken: 'a2', refreshToken: 'r2' });
    });

    it('spends the refresh token once for concurrent requests', async () => {
      const fetchMock = mockExpiry();
      setApiTokens({ accessToken: 'a1', refreshToken: 'r1' });

      await Promise.all([api('/things'), api('/things'), api('/things')]);

      const refreshes = fetchMock.mock.calls.filter(([url]) => new URL(url as string).pathname === '/auth/refresh');
      expect(refreshes).toHaveLength(1);
    });

    it('uses tokens another tab already renewed instead of spending the old refresh token again', async () => {
      const fetchMock = mockExpiry();
      setTokenPersistence(persistence({ accessToken: 'a2', refreshToken: 'r2' }));
      setApiTokens({ accessToken: 'a1', refreshToken: 'r1' });

      await expect(api('/things')).resolves.toEqual({ ok: true });

      expect(fetchMock.mock.calls.map(([url]) => new URL(url as string).pathname)).not.toContain('/auth/refresh');
    });

    it('keeps the session when the refresh fails for a reason that may pass', async () => {
      mockExpiry({ status: 503, body: { message: 'Service unavailable' } });
      const onUnauthorized = vi.fn();
      setUnauthorizedHandler(onUnauthorized);
      setApiTokens({ accessToken: 'a1', refreshToken: 'r1' });

      await expect(api('/things')).rejects.toMatchObject({ status: 503 });
      expect(onUnauthorized).not.toHaveBeenCalled();
    });
  });

  it('reports a network failure as status 0', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    await expect(api('/x')).rejects.toMatchObject({ status: 0 });
  });

  it('leaves empty values out of the query string', () => {
    expect(toQueryString({ from: '2026-12-01', to: '', employeeId: undefined, page: 2 })).toBe('?from=2026-12-01&page=2');
    expect(toQueryString({})).toBe('');
  });
});
