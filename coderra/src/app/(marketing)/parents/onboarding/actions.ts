'use server'

import { headers } from 'next/headers'
import { repository } from '@/lib/data'
import { audit } from '@/lib/audit'
import { rateLimit } from '@/lib/rate-limit'
import { fieldErrors, onboardingSchema, type FormState } from '@/lib/validation'

/**
 * The onboarding questionnaire.
 *
 * The answers are sensitive — they describe how a specific child struggles — so they
 * go into their own table, reachable only by the assigned tutor and admins, and
 * saving is audit-logged. Nothing here is a medical field, and the form is built so
 * a parent can skip any question without penalty.
 */
export async function submitOnboarding(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const requestHeaders = await headers()
  const ip = requestHeaders.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'local'
  const limit = rateLimit(`onboarding:${ip}`, 10, 60 * 60 * 1000)
  if (!limit.allowed) {
    return { status: 'error', message: 'Too many submissions. Please try again later.' }
  }

  const read = (name: string) => {
    const value = formData.get(name)
    return typeof value === 'string' && value.length > 0 ? value : undefined
  }

  const parsed = onboardingSchema.safeParse({
    studentFirstName: formData.get('studentFirstName'),
    yearGroup: formData.get('yearGroup'),
    approxAge: formData.get('approxAge'),
    priorExperience: formData.get('priorExperience'),
    languagesUsed: formData.get('languagesUsed'),
    enjoys: formData.get('enjoys'),
    findsDifficult: formData.get('findsDifficult'),
    preferredFormat: read('preferredFormat'),
    preferredSessionMinutes: formData.get('preferredSessionMinutes'),
    instructionStyle: read('instructionStyle'),
    helpsConcentration: formData.get('helpsConcentration'),
    makesLearningHard: formData.get('makesLearningHard'),
    reasonableAdjustments: formData.get('reasonableAdjustments'),
    goals: formData.get('goals'),
    anythingElse: formData.get('anythingElse'),
  })

  if (!parsed.success) {
    return {
      status: 'error',
      message: 'Something needs another look — see the message below.',
      errors: fieldErrors(parsed.error),
    }
  }

  const data = parsed.data

  // A student record cannot exist without a guardian, so the questionnaire creates
  // the student only alongside a parent and a guardianship row.
  const parent = await repository.createParent({
    userId: '',
    fullName: 'Awaiting parent account',
    phone: null,
    country: 'JE',
  })
  const student = await repository.createStudent({
    userId: null,
    firstName: data.studentFirstName,
    yearGroup: data.yearGroup,
    approxAge: data.approxAge,
  })
  await repository.createGuardianship({
    parentId: parent.id,
    studentId: student.id,
    relationship: 'parent',
    isPrimary: true,
    consentGivenAt: new Date().toISOString(),
  })

  await repository.saveLearningPreference({
    studentId: student.id,
    priorExperience: data.priorExperience,
    languagesUsed: data.languagesUsed
      ? data.languagesUsed.split(',').map((item) => item.trim()).filter(Boolean)
      : [],
    enjoys: data.enjoys,
    findsDifficult: data.findsDifficult,
    preferredFormat: data.preferredFormat ?? null,
    preferredSessionMinutes: data.preferredSessionMinutes,
    instructionStyle: data.instructionStyle ?? null,
    helpsConcentration: data.helpsConcentration,
    makesLearningHard: data.makesLearningHard,
    reasonableAdjustments: data.reasonableAdjustments,
    goals: data.goals,
    anythingElse: data.anythingElse,
  })

  await audit('PREFERENCES_SAVED', { subject: student.id })

  return {
    status: 'success',
    message: `Thank you. Your tutor will read this before ${data.studentFirstName}’s first session.`,
    detail:
      'You can change any of it at any time — just tell us. If you left questions blank, that is genuinely fine; we will ask about anything we need as we go.',
  }
}
