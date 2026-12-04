import axios from 'axios';
import { toast } from 'sonner';
import { notifyAccessDenied } from './accessDenied';

export const NOT_FOUND_TOAST_ID = 'record-not-found';
const NOT_FOUND_MESSAGE = 'Not found. This record does not exist or has been removed.';

const STATIC_FILE = /\.(js|mjs|css|map|png|jpe?g|gif|svg|webp|ico|woff2?|ttf|eot|mp4|pdf)$/i;
const ID_SEGMENT = /^(\d+|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i;

function parse(url: string): URL | null {
  try {
    return new URL(url, window.location.origin);
  } catch {
    return null;
  }
}

/** API calls only: the app's own pages, assets and chunks are served from this origin. */
function isApiUrl(u: URL): boolean {
  return u.origin !== window.location.origin && !STATIC_FILE.test(u.pathname);
}

/** A single-record request: one of the last two path segments is a numeric id or uuid (e.g. /tickets/12.json). */
function isDetailRequest(u: URL, method: string): boolean {
  if (method !== 'GET') return false;
  const segments = u.pathname.replace(/\.json$/i, '').split('/').filter(Boolean);
  return segments.slice(-2).some((s) => ID_SEGMENT.test(s.replace(/\.json$/i, '')));
}

/**
 * 403: any API call. The user is signed in but not allowed to open the record, so the session stays.
 * 404: only detail (GET by id) calls, because a 404 on a list or lookup is often an expected "nothing here".
 */
export function notifyForStatus(status: number, url: string, method = 'GET'): void {
  const u = parse(url);
  if (!u || !isApiUrl(u)) return;
  if (status === 403) {
    notifyAccessDenied();
  } else if (status === 404 && isDetailRequest(u, method.toUpperCase())) {
    toast.error(NOT_FOUND_MESSAGE, { id: NOT_FOUND_TOAST_ID });
  }
}

let installed = false;

/** Shows the 403 / 404 message for every API call made with fetch or the default axios instance. */
export function installDetailErrorToasts(): void {
  if (installed || typeof window === 'undefined') return;
  installed = true;

  const originalFetch = window.fetch.bind(window);
  window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const response = await originalFetch(input, init);
    if (response.status === 403 || response.status === 404) {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      const method = init?.method ?? (typeof input === 'object' && 'method' in input ? input.method : 'GET');
      notifyForStatus(response.status, url, method);
    }
    return response;
  };

  axios.interceptors.response.use(
    (response) => response,
    (error) => {
      const status = error?.response?.status;
      if (status === 403 || status === 404) {
        const config = error.config ?? {};
        const full = config.baseURL && !/^https?:\/\//i.test(config.url ?? '') ? `${config.baseURL}${config.url ?? ''}` : config.url ?? '';
        notifyForStatus(status, full, config.method ?? 'GET');
      }
      return Promise.reject(error);
    }
  );
}
