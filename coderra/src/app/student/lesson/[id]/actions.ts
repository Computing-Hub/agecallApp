'use server'

import { revalidatePath } from 'next/cache'
import { repository } from '@/lib/data'
import { requireStudentProfile } from '@/lib/auth/guards'
import { awardForActivity } from '@/lib/services/progress'
import { audit } from '@/lib/audit'
import { progressSchema } from '@/lib/validation'

/**
 * Save a step.
 *
 * The client tells us which activity and whether the student considers it finished.
 * It does not tell us who they are — that comes from the session, server-side, on
 * every call. A student can only ever write progress against their own record,
 * because the studentId is taken from the session rather than from the request.
 */
export async function saveProgress(input: {
  activityId: string
  code: string
  completed: boolean
}): Promise<{ ok: boolean }> {
  const { student } = await requireStudentProfile()

  const parsed = progressSchema.safeParse({
    activityId: input.activityId,
    code: input.code,
    completed: input.completed ? 'yes' : 'no',
  })
  if (!parsed.success) return { ok: false }

  const activity = await repository.findActivityById(parsed.data.activityId)
  if (!activity) return { ok: false }

  const existing = await repository.listProgressForStudent(student.id)
  const previous = existing.find((record) => record.activityId === activity.id)
  const attempts = (previous?.attempts ?? 0) + 1

  await repository.upsertProgress({
    studentId: student.id,
    activityId: activity.id,
    status: parsed.data.completed === 'yes' ? 'COMPLETED' : 'IN_PROGRESS',
    attempts,
    lastCode: parsed.data.code,
    completedAt: parsed.data.completed === 'yes' ? new Date().toISOString() : null,
  })

  if (parsed.data.completed === 'yes') {
    await awardForActivity(student.id, activity, attempts)
  }

  await audit('PROGRESS_SAVED', { actorId: student.userId, subject: activity.id })

  revalidatePath('/student/dashboard')
  revalidatePath(`/student/lesson/${activity.lessonId}`)
  return { ok: true }
}
