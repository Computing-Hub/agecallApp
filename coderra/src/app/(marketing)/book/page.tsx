import type { Metadata } from 'next'
import { Callout, PageHeader } from '@/components/ui'
import { listBookableSessions } from '@/lib/services/booking'
import { submitBooking } from './actions'
import { BookingForm } from './booking-form'

export const metadata: Metadata = {
  title: 'Book a session',
  description:
    'Book a free introductory session, a small-group class or one-to-one tuition with Coderra Neurodiverse Computing.',
}

/**
 * Availability changes as people book, and the data layer is only reachable at
 * request time, so this page is never prerendered.
 */
export const dynamic = 'force-dynamic'

export default async function BookPage() {
  const sessions = await listBookableSessions()

  return (
    <>
      <PageHeader
        eyebrow="Booking"
        title="Book a session"
        lead="Two steps and one page. Pick a time, tell us the minimum we need, and we will confirm by email."
      />

      <div className="mx-auto w-full max-w-4xl px-5 py-12 sm:px-8">
        <BookingForm sessions={sessions} action={submitBooking} />

        <div className="mt-10 grid gap-5 sm:grid-cols-2">
          <Callout title="Prefer to ask something first?" tone="neutral">
            <p>
              That is completely reasonable. Use the contact page — there is no obligation
              to book anything and we would rather answer questions before you commit.
            </p>
          </Callout>
          <Callout title="Paying">
            <p>
              We operate from Jersey, Channel Islands. Which payment methods are offered
              depends on where you are, and you will see the ones that actually work for
              you rather than a provider that refuses your card at the last step.
            </p>
          </Callout>
        </div>
      </div>
    </>
  )
}
