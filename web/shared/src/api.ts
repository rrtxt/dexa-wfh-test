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

let token: string | null = null;
let onUnauthorized: () => void = () => {};

export function setApiToken(value: string | null) {
  token = value;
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

export async function api<T>(path: string, { method = 'GET', query, body }: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  const isForm = body instanceof FormData;
  if (body !== undefined && !isForm) headers['Content-Type'] = 'application/json';

  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}${toQueryString(query)}`, {
      method,
      headers,
      body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, ['Cannot reach the server. Check your connection and try again.']);
  }

  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => null);
  if (res.ok) return data as T;

  // A 401 on any call but login means the session is gone.
  if (res.status === 401 && token) onUnauthorized();
  const message = data?.message;
  const messages = Array.isArray(message) ? message : typeof message === 'string' ? [message] : [];
  throw new ApiError(res.status, messages);
}
