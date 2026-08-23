import 'server-only'
import { repository } from '@/lib/data'

/**
 * Audit trail for consequential actions. The point is to be able to answer
 * "who looked at this child's learning preferences, and when?" — so reads of
 * sensitive data are logged, not only writes.
 */
export type AuditAction =
  | 'LOGIN'
  | 'LOGIN_FAILED'
  | 'LOGOUT'
  | 'ENQUIRY_CREATED'
  | 'BOOKING_CREATED'
  | 'PREFERENCES_VIEWED'
  | 'PREFERENCES_SAVED'
  | 'FEEDBACK_ADDED'
  | 'PROGRESS_SAVED'

export async function audit(
  action: AuditAction,
  options: { actorId?: string | null; subject?: string | null; detail?: string | null } = {},
): Promise<void> {
  await repository.appendAudit({
    actorId: options.actorId ?? null,
    action,
    subject: options.subject ?? null,
    detail: options.detail ?? null,
  })
}
