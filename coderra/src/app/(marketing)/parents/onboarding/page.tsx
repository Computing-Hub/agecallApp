import type { Metadata } from 'next'
import { Callout, PageHeader } from '@/components/ui'
import { submitOnboarding } from './actions'
import { OnboardingForm } from './onboarding-form'

export const metadata: Metadata = {
  title: 'Before the first session',
  description:
    'A short questionnaire about how your child learns. Educational questions only — no medical information is asked for, and every question is optional.',
}

export default function OnboardingPage() {
  return (
    <>
      <PageHeader
        eyebrow="Before the first session"
        title="Tell us what helps"
        lead="Twenty short questions, all but one optional, and none of them medical. The point is that your child’s first lesson is planned around them rather than adjusted after it goes badly."
      />

      <div className="mx-auto w-full max-w-3xl px-5 py-12 sm:px-8">
        <Callout title="We do not ask about diagnoses">
          <p>
            There is no question below about a diagnosis, a condition, medication or an
            EHCP, and there is no field in our system to store one. We ask what helps your
            child learn, because two students with the same diagnosis often need opposite
            things from a lesson.
          </p>
          <p className="mt-3">
            If you want to mention something because it helps us teach, you are very welcome
            to in the last box. It is never required.
          </p>
        </Callout>

        <div className="mt-10">
          <OnboardingForm action={submitOnboarding} />
        </div>
      </div>
    </>
  )
}
