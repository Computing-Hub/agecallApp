import { z } from 'zod'

/**
 * Every Server Action parses its input through one of these before anything else
 * happens. Nothing unvalidated reaches a service, and the messages are written to be
 * read by a worried parent rather than a developer.
 */

const requiredText = (label: string, max = 500) =>
  z
    .string()
    .trim()
    .min(1, `Please enter ${label}.`)
    .max(max, 'That is longer than we can store — please shorten it.')

const optionalText = (max = 1000) =>
  z
    .string()
    .trim()
    .max(max, 'That is longer than we can store — please shorten it.')
    .optional()
    .transform((value) => (value && value.length > 0 ? value : null))

const optionalWholeNumber = () =>
  z
    .string()
    .trim()
    .optional()
    .transform((value) => {
      if (!value) return null
      const parsed = Number(value)
      return Number.isFinite(parsed) ? Math.trunc(parsed) : null
    })

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Please enter your email address.')
    .email('That does not look like an email address.'),
  password: z.string().min(1, 'Please enter your password.'),
})

export const enquirySchema = z.object({
  parentName: requiredText('your name', 120),
  email: z
    .string()
    .trim()
    .min(1, 'Please enter an email address so we can reply.')
    .email('That does not look like an email address.'),
  phone: optionalText(40),
  studentAge: optionalWholeNumber().refine(
    (value) => value === null || (value >= 4 && value <= 25),
    { message: 'Please enter an age between 4 and 25.' },
  ),
  yearGroup: optionalText(40),
  programme: optionalText(40),
  message: requiredText('a message', 2000),
})

export const bookingSchema = z.object({
  sessionId: requiredText('a session', 60),
  parentName: requiredText('your name', 120),
  email: z
    .string()
    .trim()
    .min(1, 'Please enter an email address so we can confirm the booking.')
    .email('That does not look like an email address.'),
  phone: optionalText(40),
  studentFirstName: requiredText("your child's first name", 60),
  studentYearGroup: optionalText(40),
  notes: optionalText(1000),
  // Consent is a deliberate, explicit act — never a pre-ticked box.
  consent: z.literal('yes', {
    message: 'We need a parent or guardian to confirm this before we can book.',
  }),
})

/**
 * The onboarding questionnaire.
 *
 * Note what is absent: there is no diagnosis field, no medical field, and no
 * "condition" field. Every question except the child's first name is optional, and
 * every question is about teaching. That is the design, not an oversight.
 */
export const onboardingSchema = z.object({
  studentFirstName: requiredText("your child's first name", 60),
  yearGroup: optionalText(40),
  approxAge: optionalWholeNumber(),
  priorExperience: optionalText(1000),
  languagesUsed: optionalText(200),
  enjoys: optionalText(1000),
  findsDifficult: optionalText(1000),
  preferredFormat: z.enum(['ONE_TO_ONE', 'SMALL_GROUP']).nullish(),
  preferredSessionMinutes: optionalWholeNumber(),
  instructionStyle: z
    .enum(['spoken', 'written', 'demonstration', 'combination'])
    .nullish(),
  helpsConcentration: optionalText(1000),
  makesLearningHard: optionalText(1000),
  reasonableAdjustments: optionalText(1000),
  goals: optionalText(1000),
  anythingElse: optionalText(2000),
})

export const progressSchema = z.object({
  activityId: requiredText('an activity', 80),
  code: z.string().max(20_000, 'That program is too long to save.'),
  completed: z.enum(['yes', 'no']),
})

/** Turns a Zod failure into `{ field: message }` for rendering next to inputs. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const result: Record<string, string> = {}
  for (const issue of error.issues) {
    const key = issue.path[0]
    if (typeof key === 'string' && !result[key]) result[key] = issue.message
  }
  return result
}

export type FormState = {
  status: 'idle' | 'error' | 'success'
  message?: string
  errors?: Record<string, string>
  /** Free-form payload a successful action wants to show back, e.g. a reference. */
  detail?: string
}

export const IDLE: FormState = { status: 'idle' }
