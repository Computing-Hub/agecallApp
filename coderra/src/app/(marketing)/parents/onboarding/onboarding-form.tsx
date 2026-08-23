'use client'

import { useActionState } from 'react'
import { Button, Callout, Card } from '@/components/ui'
import { RadioGroup, TextArea, TextField } from '@/components/ui/fields'
import { IDLE, type FormState } from '@/lib/validation'

/**
 * The questionnaire.
 *
 * Grouped into four short sections with headings, rather than presented as one long
 * scroll, because a twenty-question form is a working-memory problem before it is
 * anything else. Every question except the child's first name is optional, and the
 * form says so repeatedly instead of once at the top.
 */
export function OnboardingForm({
  action,
}: {
  action: (state: FormState, formData: FormData) => Promise<FormState>
}) {
  const [state, formAction, pending] = useActionState(action, IDLE)

  if (state.status === 'success') {
    return (
      <Card className="border-2 border-brand">
        <h2 className="text-2xl font-bold text-ink">{state.message}</h2>
        <p className="mt-3 text-lg text-ink-soft prose-measure">{state.detail}</p>
      </Card>
    )
  }

  return (
    <form action={formAction} className="grid gap-10">
      {state.status === 'error' && state.message ? (
        <p
          role="alert"
          className="rounded-xl border-2 border-[#8f2a12] bg-[#fdeee9] p-4 font-semibold text-[#8f2a12]"
        >
          {state.message}
        </p>
      ) : null}

      <section aria-labelledby="about-section" className="grid gap-5">
        <div>
          <h2 id="about-section" className="text-xl font-bold text-ink">
            About your child
          </h2>
          <p className="mt-1 text-ink-soft">Only the first name is needed.</p>
        </div>
        <div className="grid gap-5 sm:grid-cols-3">
          <TextField
            name="studentFirstName"
            label="First name"
            required
            error={state.errors?.studentFirstName}
          />
          <TextField name="yearGroup" label="School year" hint="For example: Year 8." />
          <TextField name="approxAge" label="Age" type="number" />
        </div>
      </section>

      <section aria-labelledby="experience-section" className="grid gap-5">
        <div>
          <h2 id="experience-section" className="text-xl font-bold text-ink">
            What they have done before
          </h2>
          <p className="mt-1 text-ink-soft">
            Guesses are fine. “I have no idea” is also a useful answer.
          </p>
        </div>
        <TextArea
          name="priorExperience"
          label="Any coding experience so far?"
          hint="School lessons, a club, YouTube, Minecraft mods, nothing at all — it all counts."
          rows={3}
        />
        <TextField
          name="languagesUsed"
          label="Languages or tools they have used"
          hint="Separate them with commas. For example: Scratch, Python, micro:bit."
        />
        <TextArea
          name="enjoys"
          label="What do they enjoy?"
          hint="In computing or outside it. Knowing what holds their attention is genuinely useful for planning lessons."
          rows={3}
        />
        <TextArea
          name="findsDifficult"
          label="What do they find difficult?"
          hint="About learning — for example starting an open-ended task, or long written questions."
          rows={3}
        />
      </section>

      <section aria-labelledby="how-section" className="grid gap-6">
        <div>
          <h2 id="how-section" className="text-xl font-bold text-ink">
            How they learn best
          </h2>
          <p className="mt-1 text-ink-soft">
            This is the part that changes how sessions are actually run.
          </p>
        </div>

        <RadioGroup
          name="instructionStyle"
          legend="Do they do better with instructions that are…"
          options={[
            { value: 'spoken', label: 'Spoken', description: 'Told out loud.' },
            { value: 'written', label: 'Written', description: 'In the chat, to read back.' },
            {
              value: 'demonstration',
              label: 'Demonstrated',
              description: 'Shown on screen first, then tried.',
            },
            {
              value: 'combination',
              label: 'A combination',
              description: 'Shown and written down together.',
            },
          ]}
        />

        <RadioGroup
          name="preferredFormat"
          legend="One-to-one or a small group?"
          hint="If you are not sure, leave it — the introductory session usually makes it obvious."
          options={[
            {
              value: 'SMALL_GROUP',
              label: 'Small group',
              description: 'Three to six students, working alongside others.',
            },
            {
              value: 'ONE_TO_ONE',
              label: 'One-to-one',
              description: 'Just them and the tutor.',
            },
          ]}
        />

        <TextField
          name="preferredSessionMinutes"
          label="Preferred session length in minutes"
          type="number"
          hint="Sessions are normally 45 minutes. Tell us if that is too long or too short."
        />

        <TextArea
          name="helpsConcentration"
          label="What helps them concentrate?"
          hint="For example: knowing exactly how long something will last, a break halfway, background music, a clear finish line."
          rows={3}
        />
        <TextArea
          name="makesLearningHard"
          label="What tends to make learning harder?"
          hint="For example: being put on the spot, noise, unexpected changes, too much on screen at once."
          rows={3}
        />
        <TextArea
          name="reasonableAdjustments"
          label="Any adjustments that would help during online sessions?"
          hint="Camera off, instructions repeated in the chat, extra thinking time, warning before a change of activity — anything at all."
          rows={3}
        />
      </section>

      <section aria-labelledby="goals-section" className="grid gap-5">
        <div>
          <h2 id="goals-section" className="text-xl font-bold text-ink">
            What you are hoping for
          </h2>
        </div>
        <TextArea
          name="goals"
          label="What would you like them to achieve?"
          hint="“Pass the GCSE” and “stop dreading Tuesdays” are both completely valid answers."
          rows={3}
        />
        <TextArea
          name="anythingElse"
          label="Anything else you would like the tutor to know?"
          rows={4}
        />
      </section>

      <Callout title="Before you send this" tone="neutral">
        <p>
          These answers go to your child’s tutor and to an administrator, and to nobody
          else. They are stored separately from the rest of your account so they can be
          deleted on their own if you ever want them removed, without ending your child’s
          enrolment.
        </p>
      </Callout>

      <div>
        <Button type="submit" size="lg" disabled={pending}>
          {pending ? 'Sending…' : 'Send this to the tutor'}
        </Button>
        <p className="mt-3 text-ink-muted">
          Blank answers are fine. We will ask about anything we need as we go.
        </p>
      </div>
    </form>
  )
}
