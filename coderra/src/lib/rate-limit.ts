import 'server-only'

/**
 * A fixed-window counter, in process memory.
 *
 * This is honest about what it is: enough to stop a script hammering the login form
 * from one place, and no more. It is per-instance, so a horizontally scaled
 * deployment needs a shared store (Redis or a Postgres table) before this can be
 * called a real control. Documented in docs/SECURITY.md rather than glossed over.
 */
type Window = { count: number; resetAt: number }

const windows = new Map<string, Window>()

export type RateLimitResult = { allowed: boolean; retryAfterSeconds: number }

export function rateLimit(
  key: string,
  limit: number,
  windowMs: number,
): RateLimitResult {
  const now = Date.now()
  const existing = windows.get(key)

  if (!existing || existing.resetAt <= now) {
    windows.set(key, { count: 1, resetAt: now + windowMs })
    // Opportunistic cleanup; this map would otherwise grow without bound.
    if (windows.size > 5000) {
      for (const [k, v] of windows) if (v.resetAt <= now) windows.delete(k)
    }
    return { allowed: true, retryAfterSeconds: 0 }
  }

  existing.count += 1
  if (existing.count > limit) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    }
  }
  return { allowed: true, retryAfterSeconds: 0 }
}
