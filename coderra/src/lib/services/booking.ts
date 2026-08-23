import 'server-only'
import { repository } from '@/lib/data'
import { getPaymentProvider } from '@/lib/payments'
import { getMailer } from '@/lib/email'
import { audit } from '@/lib/audit'
import { env } from '@/lib/env'
import type { BookingType, ClassSession } from '@/lib/data/types'

/**
 * Booking business logic. Framework-agnostic: it takes plain values, talks to the
 * repository and the provider interfaces, and returns a result. The Server Action
 * above it does authentication, validation and redirecting — not this.
 */

export type BookableSession = ClassSession & {
  spacesRemaining: number
  courseTitle: string | null
  type: BookingType
}

export function sessionType(session: ClassSession): BookingType {
  if (session.isIntro) return 'INTRO'
  return session.format === 'ONE_TO_ONE' ? 'ONE_TO_ONE' : 'SMALL_GROUP'
}

export async function listBookableSessions(): Promise<BookableSession[]> {
  const sessions = await repository.listUpcomingSessions(new Date().toISOString())
  const courses = await repository.listCourses()

  return sessions
    .map((session) => ({
      ...session,
      spacesRemaining: Math.max(0, session.capacity - session.bookedCount),
      courseTitle: courses.find((c) => c.id === session.courseId)?.title ?? null,
      type: sessionType(session),
    }))
    .filter((session) => session.spacesRemaining > 0)
}

export type BookingRequest = {
  sessionId: string
  parentName: string
  email: string
  phone: string | null
  studentFirstName: string
  studentYearGroup: string | null
  notes: string | null
}

export type BookingOutcome =
  | { ok: true; reference: string; when: string; payment: string }
  | { ok: false; reason: string }

/**
 * Creates the parent, the student and the guardianship link together, because a
 * student record must never exist without a guardian attached to it.
 */
export async function requestBooking(request: BookingRequest): Promise<BookingOutcome> {
  const session = await repository.findSessionById(request.sessionId)
  if (!session) {
    return { ok: false, reason: 'That session is no longer available. Please choose another.' }
  }
  if (session.bookedCount >= session.capacity) {
    return {
      ok: false,
      reason: 'Somebody took the last place while you were filling this in. Please choose another time.',
    }
  }

  const parent = await repository.createParent({
    // No user account yet — this is a pre-account enquiry-style booking.
    userId: '',
    fullName: request.parentName,
    phone: request.phone,
    country: 'JE',
  })

  const student = await repository.createStudent({
    userId: null,
    firstName: request.studentFirstName,
    yearGroup: request.studentYearGroup,
    approxAge: null,
  })

  await repository.createGuardianship({
    parentId: parent.id,
    studentId: student.id,
    relationship: 'parent',
    isPrimary: true,
    consentGivenAt: new Date().toISOString(),
  })

  const booking = await repository.createBooking({
    sessionId: session.id,
    parentId: parent.id,
    studentId: student.id,
    type: sessionType(session),
    status: 'REQUESTED',
    notes: request.notes,
    createdAt: new Date().toISOString(),
  })

  await repository.incrementSessionBookedCount(session.id, 1)

  // Payment goes through the provider abstraction, so a Jersey business can start on
  // invoices and move to cards later without this code changing.
  const provider = getPaymentProvider()
  const checkout = await provider.createCheckout({
    bookingId: booking.id,
    description: `${sessionType(session)} session`,
    money: { amountMinor: session.priceMinor, currency: session.currency },
    returnUrl: '/book/confirmed',
  })

  let paymentSummary: string
  if (checkout.kind === 'free') {
    paymentSummary = 'Nothing to pay — the introductory session is free.'
  } else if (checkout.kind === 'invoice') {
    paymentSummary = `${checkout.instructions} Your reference is ${checkout.reference}.`
    await repository.createPayment({
      bookingId: booking.id,
      parentId: parent.id,
      amountMinor: session.priceMinor,
      currency: session.currency,
      provider: provider.id,
      providerRef: checkout.reference,
      status: 'PENDING',
    })
  } else {
    paymentSummary = 'You will be taken to our payment provider to finish.'
  }

  await getMailer().send({
    to: env.enquiryToEmail,
    subject: `New booking request — ${request.studentFirstName}`,
    body: [
      `Parent: ${request.parentName} <${request.email}>`,
      `Student: ${request.studentFirstName}${request.studentYearGroup ? ` (${request.studentYearGroup})` : ''}`,
      `Session: ${session.startsAt} (${session.durationMinutes} minutes)`,
      request.notes ? `Notes: ${request.notes}` : null,
    ]
      .filter(Boolean)
      .join('\n'),
  })

  await audit('BOOKING_CREATED', {
    subject: booking.id,
    detail: `${sessionType(session)} on ${session.startsAt}`,
  })

  return {
    ok: true,
    reference: booking.id.slice(-6).toUpperCase(),
    when: session.startsAt,
    payment: paymentSummary,
  }
}
