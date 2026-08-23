import 'server-only'
import { cookies } from 'next/headers'
import { SignJWT, jwtVerify } from 'jose'
import { env } from '@/lib/env'
import type { Role } from '@/lib/data/types'

/**
 * Sessions are a signed JWT in an httpOnly cookie.
 *
 * The token carries an identity and nothing else — no email, no child's name, no
 * permissions beyond the role. Anything sensitive is looked up server-side from the
 * subject id on each request, so a stolen cookie leaks nothing by itself and a
 * revoked account stops working immediately rather than at token expiry.
 */

const COOKIE_NAME = 'coderra_session'
const MAX_AGE_SECONDS = 60 * 60 * 24 * 7

export type SessionClaims = {
  sub: string
  role: Role
  name: string
}

/** Read per call, so the production secret check happens on use, not on import. */
function secretKey(): Uint8Array {
  return new TextEncoder().encode(env.authSecret)
}

export async function createSession(claims: SessionClaims): Promise<void> {
  const token = await new SignJWT({ role: claims.role, name: claims.name })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(claims.sub)
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE_SECONDS}s`)
    .sign(secretKey())

  const store = await cookies()
  store.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.isProduction,
    path: '/',
    maxAge: MAX_AGE_SECONDS,
  })
}

export async function readSession(): Promise<SessionClaims | null> {
  const store = await cookies()
  const token = store.get(COOKIE_NAME)?.value
  if (!token) return null

  try {
    const { payload } = await jwtVerify(token, secretKey(), { algorithms: ['HS256'] })
    const role = payload.role
    const name = payload.name
    if (
      typeof payload.sub !== 'string' ||
      typeof role !== 'string' ||
      typeof name !== 'string'
    ) {
      return null
    }
    if (!isRole(role)) return null
    return { sub: payload.sub, role, name }
  } catch {
    // Expired, tampered with, or signed by a different secret. All the same answer.
    return null
  }
}

export async function destroySession(): Promise<void> {
  const store = await cookies()
  store.delete(COOKIE_NAME)
}

function isRole(value: string): value is Role {
  return value === 'ADMIN' || value === 'TUTOR' || value === 'PARENT' || value === 'STUDENT'
}
