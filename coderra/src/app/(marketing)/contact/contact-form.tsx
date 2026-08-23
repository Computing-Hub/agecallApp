'use client'

import { useActionState } from 'react'
import { Button, Card } from '@/components/ui'
import { SelectField, TextArea, TextField } from '@/components/ui/fields'
import { IDLE, type FormState } from '@/lib/validation'

export function ContactForm({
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
    <form action={formAction} className="grid gap-5">
      {state.status === 'error' && state.message ? (
        <p
          role="alert"
          className="rounded-xl border-2 border-[#8f2a12] bg-[#fdeee9] p-4 font-semibold text-[#8f2a12]"
        >
          {state.message}
        </p>
      ) : null}

      <div className="grid gap-5 sm:grid-cols-2">
        <TextField name="parentName" label="Your name" required error={state.errors?.parentName} />
        <TextField
          name="email"
          label="Your email address"
          type="email"
          required
          error={state.errors?.email}
        />
        <TextField name="phone" label="Phone number" type="tel" error={state.errors?.phone} />
        <TextField
          name="studentAge"
          label="Your child’s age"
          type="number"
          error={state.errors?.studentAge}
        />
        <TextField
          name="yearGroup"
          label="School year"
          hint="For example: Year 8."
          error={state.errors?.yearGroup}
        />
        <SelectField
          name="programme"
          label="Which programme interests you?"
          options={[
            { value: 'explorer', label: 'Explorer (around 9–12)' },
            { value: 'coder', label: 'Coder (around 12–16)' },
            { value: 'gcse', label: 'GCSE Computer Science support' },
            { value: 'unsure', label: 'Not sure yet' },
          ]}
          error={state.errors?.programme}
        />
      </div>

      <TextArea
        name="message"
        label="Your message"
        required
        rows={6}
        hint="Tell us as much or as little as you like. There is no wrong way to start this."
        error={state.errors?.message}
      />

      <div>
        <Button type="submit" size="lg" disabled={pending}>
          {pending ? 'Sending…' : 'Send message'}
        </Button>
      </div>
    </form>
  )
}
