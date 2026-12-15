import type { TokenPair } from './types';

export const API_URL: string = (import.meta.env.VITE_API_URL ?? 'http://localhost:3000').replace(/\/$/, '');

/** An error response from the API: `{ statusCode, message }`, where `message` is one string or one per invalid field. */
export class ApiError extends Error {
  constructor(readonly status: number, readonly messages: string[]) {
    super(messages.join('\n') || `Request failed (${status})`);
  }

  /** Field errors from a 400, keyed by field: the API words them as "email: Invalid email address". */
  fieldErrors(): Record<string, string> {
    const out: Record<string, string> = {};
    for (const m of this.messages) {
      const match = /^([\w.]+): (.+)$/.exec(m);
      if (match && !out[match[1]]) out[match[1]] = match[2];
    }
    return out;
  }
}

export type Tokens = Pick<TokenPair, 'accessToken' | 'refreshToken'>;

export interface TokenPersistence {
  load(): Tokens | null;
  save(tokens: Tokens): void;
  lockName: string;
}

let tokens: Tokens | null = null;
let persistence: TokenPersistence | null = null;
let onUnauthorized: () => void = () => {};
let renewing: Promise<Tokens | null> | null = null;

export function setApiTokens(value: Tokens | null) {
  tokens = value;
}

export function setTokenPersistence(value: TokenPersistence | null) {
  persistence = value;
}

export function setUnauthorizedHandler(handler: () => void) {
  onUnauthorized = handler;
}

type Query = Record<string, string | number | boolean | null | undefined>;

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  query?: Query;
  /** Sent as JSON, or as-is when it is FormData (the browser sets the multipart boundary). */
  body?: unknown;
}

export function toQueryString(query: Query = {}) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== '') params.set(key, String(value));
  }
  const s = params.toString();
  return s ? `?${s}` : '';
}

async function send(path: string, { method = 'GET', query, body }: RequestOptions, accessToken?: string) {
  const headers: Record<string, string> = {};
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
  const isForm = body instanceof FormData;
  if (body !== undefined && !isForm) headers['Content-Type'] = 'application/json';
  try {
    return await fetch(`${API_URL}${path}${toQueryString(query)}`, {
      method,
      headers,
      body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, ['Cannot reach the server. Check your connection and try again.']);
  }
}

async function toError(res: Response) {
  const data = await res.json().catch(() => null);
  const message = data?.message;
  return new ApiError(res.status, Array.isArray(message) ? message : typeof message === 'string' ? [message] : []);
}

function withRefreshLock<T>(run: () => Promise<T>): Promise<T> {
  const locks = typeof navigator !== 'undefined' ? navigator.locks : undefined;
  return locks && persistence ? locks.request(persistence.lockName, run) : run();
}

/** Refresh tokens are single use: concurrent 401s share one refresh, and tabs take turns behind a lock. */
function renew(stale: Tokens): Promise<Tokens | null> {
  renewing ??= withRefreshLock(async () => {
    // Another tab may have refreshed already.
    const latest = persistence?.load() ?? tokens;
    if (latest && latest.refreshToken !== stale.refreshToken) {
      tokens = latest;
      return latest;
    }
    const res = await send('/auth/refresh', { method: 'POST', body: { refreshToken: stale.refreshToken } });
    if (res.status === 400 || res.status === 401) return null;
    if (!res.ok) throw await toError(res);
    const pair = (await res.json()) as TokenPair;
    tokens = { accessToken: pair.accessToken, refreshToken: pair.refreshToken };
    persistence?.save(tokens);
    return tokens;
  }).finally(() => {
    renewing = null;
  });
  return renewing;
}

const TOKEN_PATHS = new Set(['/auth/login', '/auth/refresh', '/auth/logout']);

export async function api<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const sent = tokens;
  let res = await send(path, options, sent?.accessToken);

  if (res.status === 401 && sent && !TOKEN_PATHS.has(path)) {
    const renewed = await renew(sent);
    if (renewed) res = await send(path, options, renewed.accessToken);
  }

  if (res.status === 204) return undefined as T;
  if (res.ok) return (await res.json().catch(() => null)) as T;

  if (res.status === 401 && sent && !TOKEN_PATHS.has(path)) onUnauthorized();
  throw await toError(res);
}
