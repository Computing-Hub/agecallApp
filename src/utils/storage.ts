/**
 * localStorage writes here are not best-effort: they are the only persistence in the app.
 * A silently swallowed failure means a caregiver configures the whole device, closes the
 * tab, and loses everything. These helpers report failure so the UI can say so.
 */
export type WriteResult =
  | { ok: true }
  | { ok: false; quotaExceeded: boolean; message: string };

function isQuotaError(err: unknown): boolean {
  if (!(err instanceof DOMException)) return false;
  return (
    err.name === 'QuotaExceededError' ||
    err.name === 'NS_ERROR_DOM_QUOTA_REACHED' || // Firefox
    err.code === 22
  );
}

export function writeJson(key: string, value: unknown): WriteResult {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return { ok: true };
  } catch (err) {
    const quotaExceeded = isQuotaError(err);
    return {
      ok: false,
      quotaExceeded,
      message: quotaExceeded
        ? 'This device is out of storage space, so your changes were NOT saved. Remove a contact photo, then try again.'
        : 'Your changes could not be saved on this device.',
    };
  }
}

/**
 * Read and JSON-parse a key, merging over `fallback` so config saved by an older version
 * of the app still gains any fields added since. Without this merge, every new setting is
 * `undefined` for existing installs.
 */
export function readJsonMerged<T extends object>(key: string, fallback: T): T {
  try {
    const saved = localStorage.getItem(key);
    if (!saved) return fallback;
    const parsed = JSON.parse(saved);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return fallback;
    return { ...fallback, ...(parsed as Partial<T>) };
  } catch {
    return fallback;
  }
}
