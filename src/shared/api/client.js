// The one HTTP client for the backend. Adds the access token, turns error responses
// into ApiError, and renews the session once when a request comes back 401.

const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '';

/**
 * A failed request. `message` is ready to show a parent. `status` is the HTTP status (0 = no answer).
 * `body` is the parsed error body (null if there was none), usually ASP.NET ProblemDetails plus the
 * API's own `code`: { title, detail, status, code, errors: { field: [messages] } }.
 * dataService reads `body.code` to tell 409s apart (ALREADY_SET, GOAL_NOT_IN_HOME_PROGRAM, REPORT_PDF_NOT_READY).
 */
export class ApiError extends Error {
  constructor(message, status, body = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.body = body;
  }
}

// Set by the auth store, so this file does not import it (avoids a circular import).
let handlers = { getToken: () => null, refresh: async () => false };
export const setAuthHandlers = (next) => {
  handlers = { ...handlers, ...next };
};

// The message for a failed request: the server's own words first (see ApiError for the body shape).
function errorMessage(body, status) {
  if (body?.detail) return body.detail;
  if (body?.message) return body.message; // bodies that carry a plain { message }
  const firstFieldError = body?.errors && Object.values(body.errors).flat()[0];
  if (firstFieldError) return firstFieldError;
  if (body?.title) return body.title;
  if (status === 403) return 'You do not have permission to do this.';
  if (status === 0) return 'Cannot reach the server. Please check your connection.'; // no answer at all
  // A 5xx with no body: the server (or, in dev, the proxy in front of it) failed. Not the parent's connection.
  if (status >= 500) return 'The server is having a problem. Please try again in a few minutes.';
  return 'Something went wrong. Please try again.';
}

// A 2xx answer whose body isn't JSON, such as an HTML page from a misrouted request.
const UNREADABLE = 'The server sent an answer the app could not read. Please try again.';

async function send(path, { method = 'GET', body, auth = true, accept = 'application/json' } = {}) {
  const headers = { Accept: accept };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const token = auth ? handlers.getToken() : null;
  if (token) headers.Authorization = `Bearer ${token}`;

  try {
    return await fetch(`${BASE_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? body : JSON.stringify(body),
      credentials: 'include', // sends the HttpOnly refresh cookie on /api/auth calls
    });
  } catch {
    throw new ApiError(errorMessage(null, 0), 0);
  }
}

async function sendWithRenewal(path, options) {
  const res = await send(path, options);
  if (res.status === 401 && options.auth !== false && (await handlers.refresh())) {
    return send(path, options);
  }
  return res;
}

/** `{ ok: true, value }` for an empty body (value null) or valid JSON; `{ ok: false }` otherwise. */
function parseJson(text) {
  if (!text) return { ok: true, value: null };
  try {
    return { ok: true, value: JSON.parse(text) };
  } catch {
    return { ok: false, value: null };
  }
}

/**
 * Calls the API and returns the parsed JSON, or null when the body is empty (204, or a 2xx with no body).
 * Throws ApiError for an error status, and for a 2xx body that isn't JSON (so a misrouted request
 * shows an error instead of an empty list).
 * `auth: false` skips the token and the 401 retry (login, refresh, logout).
 */
export async function request(path, options = {}) {
  const res = await sendWithRenewal(path, options);
  const parsed = parseJson(res.status === 204 ? '' : await res.text());
  if (!res.ok) throw new ApiError(errorMessage(parsed.value, res.status), res.status, parsed.value);
  if (!parsed.ok) throw new ApiError(UNREADABLE, res.status);
  return parsed.value;
}

/** Fetches a file. Returns its blob and the server's file name (null if not readable). */
export async function download(path, accept) {
  const res = await sendWithRenewal(path, { accept });
  if (!res.ok) {
    const body = parseJson(await res.text()).value;
    throw new ApiError(errorMessage(body, res.status), res.status, body);
  }
  const disposition = res.headers.get('Content-Disposition') ?? '';
  const filename = /filename="?([^";]+)"?/i.exec(disposition)?.[1] ?? null;
  return { blob: await res.blob(), filename };
}

export const api = {
  get: (path, options) => request(path, { ...options, method: 'GET' }),
  post: (path, body, options) => request(path, { ...options, method: 'POST', body }),
  put: (path, body, options) => request(path, { ...options, method: 'PUT', body }),
  patch: (path, body, options) => request(path, { ...options, method: 'PATCH', body }),
  delete: (path, options) => request(path, { ...options, method: 'DELETE' }),
  download,
};

/**
 * Full address of a link the API returns as a path, e.g. a signed cover `/api/files/...`, so an
 * <img> loads it from the API when the built app runs on another domain. Full URLs are kept.
 */
export const apiUrl = (link) => (typeof link === 'string' && link.startsWith('/') && !link.startsWith('//') ? `${BASE_URL}${link}` : link);
