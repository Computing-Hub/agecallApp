'use client'

import { useActionState } from 'react'
import { Button } from '@/components/ui'
import { TextField } from '@/components/ui/fields'
import { IDLE, type FormState } from '@/lib/validation'

/**
 * The sign-in form. The failure message is announced with role="alert" so a screen
 * reader user is told what happened rather than being left on a form that appears
 * to have done nothing.
 */
export function LoginForm({
  action,
}: {
  action: (state: FormState, formData: FormData) => Promise<FormState>
}) {
  const [state, formAction, pending] = useActionState(action, IDLE)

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

      <TextField
        name="email"
        label="Email address"
        type="email"
        required
        error={state.errors?.email}
      />
      <TextField
        name="password"
        label="Password"
        type="password"
        required
        error={state.errors?.password}
      />

      <Button type="submit" size="lg" disabled={pending}>
        {pending ? 'Signing in…' : 'Sign in'}
      </Button>
    </form>
  )
}
