import { toast } from 'sonner';

const DEFAULT_MESSAGE = 'You are not authorized to access this';
export const ACCESS_DENIED_TOAST_ID = 'access-denied';

/**
 * Shows the "access denied" message for an HTTP 403.
 *
 * 403 means the user is signed in but may not open this record, so the session is left alone.
 * Only 401 ends it. The fixed toast id means several 403s from one page show a single message.
 */
export function notifyAccessDenied(serverMessage?: unknown): void {
  // Always the fixed message: server text varies by endpoint and is not meant for end users.
  void serverMessage;
  toast.error(DEFAULT_MESSAGE, { id: ACCESS_DENIED_TOAST_ID });
}

/** For code that uses `fetch`: call with the response, and handle the 403 in the usual way too. */
export async function notifyIfForbidden(response: Response): Promise<boolean> {
  if (response.status !== 403) return false;
  const body = await response.clone().json().catch(() => null);
  notifyAccessDenied(body?.error);
  return true;
}
