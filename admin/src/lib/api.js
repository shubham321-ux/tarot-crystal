// Thin fetch wrapper for the backend: cookies (session) + CSRF header + uniform errors.
const BASE = import.meta.env.VITE_API_URL ?? '';

export class ApiError extends Error {
  constructor(status, payload) {
    super(payload?.message || 'Something went wrong');
    this.status = status;
    this.code = payload?.code;
    this.details = payload?.details;
  }
}

let csrf = null;
let onUnauthorized = () => {};
export const setCsrf = (t) => (csrf = t);
export const setUnauthorizedHandler = (fn) => (onUnauthorized = fn);

const qs = (q) => {
  const p = new URLSearchParams();
  Object.entries(q || {}).forEach(([k, v]) => v !== undefined && v !== null && v !== '' && p.set(k, v));
  const s = p.toString();
  return s ? `?${s}` : '';
};

async function ensureCsrf() {
  if (!csrf) {
    const r = await request('GET', '/auth/csrf');
    csrf = r.data.csrfToken;
  }
  return csrf;
}

async function request(method, path, { body, query, form, retry = true } = {}) {
  const headers = {};
  if (!['GET', 'HEAD'].includes(method)) headers['X-CSRF-Token'] = await ensureCsrf();
  let payload;
  if (form) payload = form; // browser sets the multipart boundary
  else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }
  let res;
  try {
    res = await fetch(`${BASE}/api/v1${path}${qs(query)}`, { method, headers, body: payload, credentials: 'include' });
  } catch {
    throw new ApiError(0, { message: 'Cannot reach the server. Is the API running?' });
  }
  const json = await res.json().catch(() => null);
  if (res.ok && json?.success) return json; // { data, meta? }

  const error = json?.error;
  if (res.status === 403 && error?.code?.startsWith('CSRF') && retry) {
    csrf = null; // token went stale (new session) -> fetch a fresh one and retry once
    return request(method, path, { body, query, form, retry: false });
  }
  if (res.status === 401 && !['/auth/login', '/auth/me', '/auth/csrf'].includes(path)) onUnauthorized();
  throw new ApiError(res.status, error);
}

export const api = {
  get: (path, query) => request('GET', path, { query }),
  post: (path, body) => request('POST', path, { body: body ?? {} }),
  patch: (path, body) => request('PATCH', path, { body }),
  put: (path) => request('PUT', path, { body: {} }),
  del: (path) => request('DELETE', path),
  upload: (path, form) => request('POST', path, { form }),
};

export const idOf = (o) => o?.id ?? o?._id;
export const errMsg = (e) =>
  e?.details?.length ? `${e.message}: ${e.details.map((d) => `${d.path ? d.path + ' ' : ''}${d.message}`).join('; ')}` : e?.message || 'Something went wrong';
