'use server'

import { redirect } from 'next/navigation'
import { headers } from 'next/headers'
import { repository } from '@/lib/data'
import { verifyPassword } from '@/lib/auth/password'
import { createSession, destroySession } from '@/lib/auth/session'
import { homeForRole } from '@/lib/auth/guards'
import { audit } from '@/lib/audit'
import { rateLimit } from '@/lib/rate-limit'
import { fieldErrors, loginSchema, type FormState } from '@/lib/validation'

/**
 * Sign in.
 *
 * Deliberate details:
 *  - "Email or password not recognised" is the only failure message. Saying which
 *    one was wrong tells an attacker whether an address has an account here, and
 *    the accounts here belong to children.
 *  - The password is verified even when no user matched, so the response takes
 *    roughly the same time either way.
 *  - Both outcomes are recorded in the audit log.
 */
const GENERIC_FAILURE = 'Email or password not recognised.'

/** A dummy hash so a missing user still costs one scrypt derivation. */
const DUMMY_HASH =
  'scrypt$32768$8$1$AAAAAAAAAAAAAAAAAAAAAA==$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=='

export async function signIn(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const parsed = loginSchema.safeParse({
    email: formData.get('email'),
    password: formData.get('password'),
  })

  if (!parsed.success) {
    return { status: 'error', errors: fieldErrors(parsed.error) }
  }

  // Keyed by address rather than IP alone, so one shared network does not lock a
  // whole family out because somebody else mistyped.
  const requestHeaders = await headers()
  const forwarded = requestHeaders.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'local'
  const limit = rateLimit(`login:${forwarded}:${parsed.data.email}`, 8, 10 * 60 * 1000)
  if (!limit.allowed) {
    return {
      status: 'error',
      message: `Too many attempts. Please wait ${Math.ceil(limit.retryAfterSeconds / 60)} minutes and try again.`,
    }
  }

  const user = await repository.findUserByEmail(parsed.data.email)
  const passwordMatches = await verifyPassword(
    parsed.data.password,
    user?.passwordHash ?? DUMMY_HASH,
  )

  if (!user || !user.isActive || !passwordMatches) {
    await audit('LOGIN_FAILED', { detail: parsed.data.email })
    return { status: 'error', message: GENERIC_FAILURE }
  }

  await repository.recordLogin(user.id, new Date().toISOString())
  await audit('LOGIN', { actorId: user.id })
  await createSession({ sub: user.id, role: user.role, name: user.displayName })

  redirect(homeForRole(user.role))
}

export async function signOut(): Promise<void> {
  await destroySession()
  redirect('/')
}
