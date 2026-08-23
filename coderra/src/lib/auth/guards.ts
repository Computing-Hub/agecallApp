import 'server-only'
import { redirect } from 'next/navigation'
import { repository } from '@/lib/data'
import { readSession, type SessionClaims } from './session'
import type { ParentProfile, Role, StudentProfile } from '@/lib/data/types'

/**
 * Server-side authorisation.
 *
 * Two rules this module exists to enforce:
 *
 *   1. Never trust a client-side role check. Every one of these runs on the server,
 *      in the route's layout AND again inside any Server Action that mutates.
 *   2. A role is not enough. A PARENT may only reach a student they are a guardian
 *      of, so the ownership check is a first-class function here, not an
 *      afterthought in a page component.
 */

export type Session = SessionClaims

export async function getSession(): Promise<Session | null> {
  const claims = await readSession()
  if (!claims) return null

  // The cookie is signed, but the account behind it may have been deactivated
  // since it was issued. Re-check rather than trusting the token alone.
  const user = await repository.findUserById(claims.sub)
  if (!user || !user.isActive) return null
  return claims
}

export async function requireUser(redirectTo = '/login'): Promise<Session> {
  const session = await getSession()
  if (!session) redirect(redirectTo)
  return session
}

export async function requireRole(
  roles: readonly Role[],
  redirectTo = '/login',
): Promise<Session> {
  const session = await requireUser(redirectTo)
  if (!roles.includes(session.role)) redirect('/login?denied=1')
  return session
}

/** The signed-in student's own profile. A student can reach nothing else. */
export async function requireStudentProfile(): Promise<{
  session: Session
  student: StudentProfile
}> {
  const session = await requireRole(['STUDENT'])
  const student = await repository.findStudentByUserId(session.sub)
  if (!student) redirect('/login?denied=1')
  return { session, student }
}

export async function requireParentProfile(): Promise<{
  session: Session
  parent: ParentProfile
}> {
  const session = await requireRole(['PARENT'])
  const parent = await repository.findParentByUserId(session.sub)
  if (!parent) redirect('/login?denied=1')
  return { session, parent }
}

/**
 * Ownership check. Returns the student only if the caller is genuinely entitled to
 * see them: their guardian, their tutor, or an admin. Throws rather than redirects,
 * because this is called from Server Actions as well as pages.
 */
export async function requireAccessToStudent(
  studentId: string,
): Promise<StudentProfile> {
  const session = await getSession()
  if (!session) throw new Error('Not signed in')

  const student = await repository.findStudentById(studentId)
  if (!student) throw new Error('No such student')

  if (session.role === 'ADMIN' || session.role === 'TUTOR') return student

  if (session.role === 'STUDENT') {
    if (student.userId !== session.sub) throw new Error('Not permitted')
    return student
  }

  if (session.role === 'PARENT') {
    const parent = await repository.findParentByUserId(session.sub)
    if (!parent) throw new Error('Not permitted')
    const isGuardian = await repository.isGuardianOf(parent.id, student.id)
    if (!isGuardian) throw new Error('Not permitted')
    return student
  }

  throw new Error('Not permitted')
}

/** Where each role belongs after signing in. */
export function homeForRole(role: Role): string {
  switch (role) {
    case 'STUDENT':
      return '/student/dashboard'
    case 'PARENT':
      return '/parent/dashboard'
    case 'TUTOR':
    case 'ADMIN':
      return '/admin'
  }
}
