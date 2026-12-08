const BASE = import.meta.env.VITE_API_BASE ?? '';

export function getSession() {
  try {
    return JSON.parse(localStorage.getItem('session') || 'null');
  } catch {
    return null;
  }
}

export function setSession(session) {
  if (session) localStorage.setItem('session', JSON.stringify(session));
  else localStorage.removeItem('session');
  window.dispatchEvent(new Event('session'));
}

export class ApiError extends Error {
  constructor(message, status, data) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

function fieldLabel(key) {
  return key.replaceAll('_', ' ');
}

export function errorText(data, fallback = 'Something went wrong.') {
  if (!data) return fallback;
  if (typeof data === 'string') return data;
  if (typeof data.detail === 'string') return data.detail;
  if (Array.isArray(data.detail)) {
    return data.detail.map((item) => item?.string || item?.msg || JSON.stringify(item)).join(' ');
  }
  if (typeof data.error === 'string') return data.error;
  if (typeof data.message === 'string' && Object.keys(data).length === 1) return data.message;

  const lines = [];
  for (const [key, value] of Object.entries(data)) {
    if (key === 'message') continue;
    const text = Array.isArray(value)
      ? value.map((item) => (typeof item === 'string' ? item : JSON.stringify(item))).join(' ')
      : typeof value === 'string'
        ? value
        : '';
    if (text) lines.push(key === 'non_field_errors' ? text : `${fieldLabel(key)}: ${text}`);
  }
  return lines.join('\n') || data.message || fallback;
}

async function readBody(response) {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return { detail: text };
  }
}

const IMAGE_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'webp']);
const IMAGE_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/pjpeg', 'image/png', 'image/webp', 'image/x-png']);
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export function imageFileError(file) {
  if (!file || file.size === 0) return 'Choose an image file to upload.';
  const extension = (file.name.split('.').pop() || '').toLowerCase();
  if (!IMAGE_EXTENSIONS.has(extension) || (file.type && !IMAGE_TYPES.has(file.type))) {
    return 'Use a JPG, JPEG, PNG, or WEBP image.';
  }
  if (file.size > MAX_IMAGE_BYTES) return 'Image file size must be 5 MB or less.';
  return '';
}

export async function api(path, { method = 'GET', body, auth = true } = {}) {
  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;
  const headers = {};
  if (body !== undefined && !isFormData) headers['Content-Type'] = 'application/json';

  const send = (token) => {
    const requestHeaders = { ...headers };
    if (auth && token) requestHeaders.Authorization = `Bearer ${token}`;
    return fetch(`${BASE}${path}`, {
      method,
      headers: requestHeaders,
      body: body === undefined ? undefined : isFormData ? body : JSON.stringify(body),
    });
  };

  let session = auth ? getSession() : null;
  let response = await send(session?.access);

  if (response.status === 401 && auth && session?.refresh) {
    const refreshResponse = await fetch(`${BASE}/api/users/token/refresh/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh: session.refresh }),
    });
    const refreshData = await readBody(refreshResponse);
    if (refreshResponse.ok && refreshData?.access) {
      session = { ...session, access: refreshData.access };
      setSession(session);
      response = await send(session.access);
    } else {
      setSession(null);
      throw new ApiError('Your session expired. Please sign in again.', 401, refreshData);
    }
  }

  const data = await readBody(response);
  if (!response.ok) {
    throw new ApiError(errorText(data, response.statusText || 'Request failed.'), response.status, data);
  }
  return data;
}

export function money(value) {
  const amount = Number(value);
  if (Number.isNaN(amount)) return '—';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function miles(value) {
  const amount = Number(value);
  if (Number.isNaN(amount)) return '—';
  return `${new Intl.NumberFormat('en-US').format(amount)} mi`;
}

export function when(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

export function asList(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.results)) return data.results;
  return [];
}
