import { api, ApiError, setApiToken, setUnauthorizedHandler, toQueryString } from './api';
import { mockApi } from '../../test/render';

describe('api', () => {
  afterEach(() => {
    setApiToken(null);
    setUnauthorizedHandler(() => {});
  });

  it('sends the bearer token and JSON body', async () => {
    const { fetchMock } = mockApi({ 'POST /things': { status: 201, body: { id: 1 } } });
    setApiToken('abc');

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

  it('signs out on a 401 when a token was sent, but not on a failed login', async () => {
    mockApi({ 'GET /auth/me': { status: 401, body: { message: 'Unauthorized' } }, 'POST /auth/login': { status: 401, body: { message: 'Invalid email or password' } } });
    const onUnauthorized = vi.fn();
    setUnauthorizedHandler(onUnauthorized);

    await expect(api('/auth/login', { method: 'POST', body: {} })).rejects.toThrow('Invalid email or password');
    expect(onUnauthorized).not.toHaveBeenCalled();

    setApiToken('expired');
    await expect(api('/auth/me')).rejects.toThrow('Unauthorized');
    expect(onUnauthorized).toHaveBeenCalledOnce();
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
