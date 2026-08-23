'use server'

import { headers } from 'next/headers'
import { requestBooking } from '@/lib/services/booking'
import { rateLimit } from '@/lib/rate-limit'
import { bookingSchema, fieldErrors, type FormState } from '@/lib/validation'

/**
 * Public booking. No session required — a parent booking an introductory session
 * does not have an account yet — so this is rate limited and everything it accepts
 * is validated before it reaches the service.
 */
export async function submitBooking(
  _previous: FormState,
  formData: FormData,
): Promise<FormState> {
  const requestHeaders = await headers()
  const ip = requestHeaders.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'local'
  const limit = rateLimit(`book:${ip}`, 6, 60 * 60 * 1000)
  if (!limit.allowed) {
    return {
      status: 'error',
      message:
        'That is several booking requests in a short time. Please email us instead and we will sort it out directly.',
    }
  }

  const parsed = bookingSchema.safeParse({
    sessionId: formData.get('sessionId'),
    parentName: formData.get('parentName'),
    email: formData.get('email'),
    phone: formData.get('phone'),
    studentFirstName: formData.get('studentFirstName'),
    studentYearGroup: formData.get('studentYearGroup'),
    notes: formData.get('notes'),
    consent: formData.get('consent'),
  })

  if (!parsed.success) {
    return {
      status: 'error',
      message: 'Some details need another look — see the messages below.',
      errors: fieldErrors(parsed.error),
    }
  }

  const outcome = await requestBooking({
    sessionId: parsed.data.sessionId,
    parentName: parsed.data.parentName,
    email: parsed.data.email,
    phone: parsed.data.phone,
    studentFirstName: parsed.data.studentFirstName,
    studentYearGroup: parsed.data.studentYearGroup,
    notes: parsed.data.notes,
  })

  if (!outcome.ok) {
    return { status: 'error', message: outcome.reason }
  }

  const when = new Date(outcome.when).toLocaleString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
  })

  return {
    status: 'success',
    message: `Thank you. We have pencilled ${parsed.data.studentFirstName} in for ${when}.`,
    detail: `${outcome.payment} Your reference is ${outcome.reference}. We will email ${parsed.data.email} to confirm — please check your spam folder if nothing arrives within a day.`,
  }
}
