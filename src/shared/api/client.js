// The one HTTP client for the backend. Adds the access token, turns error responses
// into ApiError, and renews the session once when a request comes back 401.

const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '';

export class ApiError extends Error {
  constructor(message, status, details) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

// Set by the auth store, so this file does not import it (avoids a circular import).
let handlers = { getToken: () => null, refresh: async () => false };
export const setAuthHandlers = (next) => {
  handlers = { ...handlers, ...next };
};

// ASP.NET ProblemDetails: { title, detail, status, errors: { field: [messages] } }
function errorMessage(body, status) {
  if (body?.detail) return body.detail;
  if (body?.message) return body.message; // bodies that carry a plain { message }
  const firstFieldError = body?.errors && Object.values(body.errors).flat()[0];
  if (firstFieldError) return firstFieldError;
  if (body?.title) return body.title;
  if (status === 403) return 'You do not have permission to do this.';
  // 0 = network failure; 5xx with no body = the dev proxy could not reach the API.
  if (status === 0 || (status >= 500 && !body)) return 'Cannot reach the server. Please check your connection.';
  return 'Something went wrong. Please try again.';
}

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

function parseJson(text) {
  try {
    return text ? JSON.parse(text) : null;
  } catch {
    return null;
  }
}

/**
 * Calls the API and returns the parsed JSON (or null for 204).
 * `auth: false` skips the token and the 401 retry (login, refresh, logout).
 */
export async function request(path, options = {}) {
  const res = await sendWithRenewal(path, options);
  const body = parseJson(res.status === 204 ? '' : await res.text());
  if (!res.ok) throw new ApiError(errorMessage(body, res.status), res.status, body);
  return body;
}

/** Fetches a file. Returns its blob and the server's file name (null if not readable). */
export async function download(path, accept) {
  const res = await sendWithRenewal(path, { accept });
  if (!res.ok) {
    const body = parseJson(await res.text());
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
