'use client'

import { useActionState, useState } from 'react'
import { Button, Callout, Card } from '@/components/ui'
import { CheckboxField, TextArea, TextField } from '@/components/ui/fields'
import { IDLE, type FormState } from '@/lib/validation'
import { formatPrice } from '@/lib/content/pricing'
import type { BookableSession } from '@/lib/services/booking'

const TYPE_LABEL = {
  INTRO: 'Introductory session',
  SMALL_GROUP: 'Small group',
  ONE_TO_ONE: 'One-to-one',
} as const

function formatWhen(iso: string): string {
  return new Date(iso).toLocaleString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
  })
}

/**
 * Booking, in two visible steps: choose a session, then give details.
 *
 * Both steps stay on one page and neither is hidden behind the other, because a
 * multi-step wizard that hides what you already chose is exactly the kind of
 * working-memory tax this service exists to avoid.
 */
export function BookingForm({
  sessions,
  action,
}: {
  sessions: BookableSession[]
  action: (state: FormState, formData: FormData) => Promise<FormState>
}) {
  const [state, formAction, pending] = useActionState(action, IDLE)
  const [filter, setFilter] = useState<'ALL' | 'INTRO' | 'SMALL_GROUP' | 'ONE_TO_ONE'>(
    'INTRO',
  )
  const [selected, setSelected] = useState<string | null>(null)

  const visible = sessions.filter((s) => filter === 'ALL' || s.type === filter)

  if (state.status === 'success') {
    return (
      <Card className="border-2 border-brand">
        <h2 className="text-2xl font-bold text-ink">{state.message}</h2>
        <p className="mt-3 text-lg text-ink-soft prose-measure">{state.detail}</p>
        <div className="mt-6 rounded-xl border border-line bg-surface-subtle p-5">
          <h3 className="font-bold text-ink">What happens next</h3>
          <ol className="mt-2 space-y-2 text-ink-soft">
            <li>1. We confirm the time by email, usually the same day.</li>
            <li>
              2. You will get a short questionnaire about what helps your child learn. Every
              question on it is optional.
            </li>
            <li>3. A joining link arrives the day before the session.</li>
          </ol>
        </div>
      </Card>
    )
  }

  return (
    <form action={formAction} className="grid gap-8">
      {state.status === 'error' && state.message ? (
        <p
          role="alert"
          className="rounded-xl border-2 border-[#8f2a12] bg-[#fdeee9] p-4 font-semibold text-[#8f2a12]"
        >
          {state.message}
        </p>
      ) : null}

      <section aria-labelledby="choose-session">
        <h2 id="choose-session" className="text-xl font-bold text-ink">
          1. Choose a session
        </h2>
        <p className="mt-1.5 text-ink-soft">
          Most families start with the free introductory session.
        </p>

        <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Filter sessions">
          {(['INTRO', 'SMALL_GROUP', 'ONE_TO_ONE', 'ALL'] as const).map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setFilter(option)}
              aria-pressed={filter === option}
              className={`inline-flex min-h-11 items-center rounded-xl border-2 px-4 py-2 font-semibold ${
                filter === option
                  ? 'border-brand bg-brand text-white'
                  : 'border-line bg-surface text-ink-soft hover:bg-surface-subtle'
              }`}
            >
              {option === 'ALL' ? 'Everything' : TYPE_LABEL[option]}
            </button>
          ))}
        </div>

        {visible.length === 0 ? (
          <Callout title="Nothing free at the moment" tone="neutral">
            <p>
              There are no open slots of that kind right now. Try another type, or use the
              contact page and we will find you a time.
            </p>
          </Callout>
        ) : (
          <fieldset className="mt-5">
            <legend className="sr-only">Available sessions</legend>
            <ul className="grid gap-3">
              {visible.map((session) => (
                <li key={session.id}>
                  <label
                    htmlFor={`session-${session.id}`}
                    className="flex cursor-pointer flex-wrap items-center gap-x-5 gap-y-2 rounded-card border-2 border-line bg-surface p-4 hover:bg-surface-subtle has-checked:border-brand has-checked:bg-brand-soft"
                  >
                    <input
                      id={`session-${session.id}`}
                      type="radio"
                      name="sessionId"
                      value={session.id}
                      checked={selected === session.id}
                      onChange={() => setSelected(session.id)}
                      className="h-5 w-5 accent-[#0d6b68]"
                    />
                    <span className="flex-1">
                      <span className="block font-bold text-ink">
                        {formatWhen(session.startsAt)}
                      </span>
                      <span className="block text-sm text-ink-soft">
                        {TYPE_LABEL[session.type]} · {session.durationMinutes} minutes
                        {session.courseTitle ? ` · ${session.courseTitle}` : ''}
                      </span>
                    </span>
                    <span className="text-right">
                      <span className="block font-bold text-ink">
                        {formatPrice(session.priceMinor)}
                      </span>
                      {session.type === 'SMALL_GROUP' ? (
                        <span className="block text-sm text-ink-muted">
                          {session.spacesRemaining} space
                          {session.spacesRemaining === 1 ? '' : 's'} left
                        </span>
                      ) : null}
                    </span>
                  </label>
                </li>
              ))}
            </ul>
            {state.errors?.sessionId ? (
              <p className="mt-2 text-sm font-semibold text-[#8f2a12]">
                {state.errors.sessionId}
              </p>
            ) : null}
          </fieldset>
        )}
      </section>

      <section aria-labelledby="your-details">
        <h2 id="your-details" className="text-xl font-bold text-ink">
          2. Your details
        </h2>
        <p className="mt-1.5 text-ink-soft">
          A parent or guardian needs to make the booking. We ask for as little as we can.
        </p>

        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <TextField
            name="parentName"
            label="Your name"
            required
            error={state.errors?.parentName}
          />
          <TextField
            name="email"
            label="Your email address"
            type="email"
            required
            error={state.errors?.email}
          />
          <TextField name="phone" label="Phone number" type="tel" error={state.errors?.phone} />
          <TextField
            name="studentFirstName"
            label="Your child’s first name"
            required
            hint="First name only — we do not need a surname to teach someone to code."
            error={state.errors?.studentFirstName}
          />
          <TextField
            name="studentYearGroup"
            label="School year"
            hint="For example: Year 8."
            error={state.errors?.studentYearGroup}
          />
        </div>

        <div className="mt-5">
          <TextArea
            name="notes"
            label="Anything we should know before the session?"
            hint="Only what would help. There is a fuller questionnaire later, and every question on that is optional too."
            rows={4}
            error={state.errors?.notes}
          />
        </div>

        <div className="mt-5">
          <CheckboxField
            name="consent"
            label="I am the parent or guardian and I am happy for my child to take part."
            hint="We record the date you gave this. You can withdraw it at any time by contacting us."
            required
            error={state.errors?.consent}
          />
        </div>
      </section>

      <div>
        <Button type="submit" size="lg" disabled={pending}>
          {pending ? 'Sending…' : 'Request this session'}
        </Button>
        <p className="mt-3 text-ink-muted">
          Nothing is charged now. The introductory session is free, and anything else is
          invoiced after we have confirmed the time with you.
        </p>
      </div>
    </form>
  )
}
