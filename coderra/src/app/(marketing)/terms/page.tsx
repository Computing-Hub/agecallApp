import type { Metadata } from 'next'
import { PageHeader } from '@/components/ui'
import {
  PolicyBody,
  PolicyContents,
  PolicySection,
  PolicyStatus,
} from '@/components/marketing/policy'

export const metadata: Metadata = {
  title: 'Terms and conditions',
  description:
    'Terms for booking, paying for, attending and cancelling online Computer Science tuition with Coderra Neurodiverse Computing.',
}

const CONTENTS = [
  { id: 'who', title: 'Who these terms are with' },
  { id: 'booking', title: 'Booking and payment' },
  { id: 'cancelling', title: 'Cancelling and rescheduling' },
  { id: 'attending', title: 'Attending sessions' },
  { id: 'accounts', title: 'Accounts' },
  { id: 'expectations', title: 'What we do and do not promise' },
  { id: 'ending', title: 'Ending the arrangement' },
] as const

export default function TermsPage() {
  return (
    <>
      <PageHeader
        eyebrow="Policies"
        title="Terms and conditions"
        lead="Written to be read. If any part of this is unclear, ask us and we will explain it rather than pointing at the clause."
      />
      <PolicyBody>
        <PolicyStatus note="These terms are a working draft and must be reviewed by a qualified adviser, together with the registered trading details of the business, before the service takes payments." />

        <PolicyContents items={CONTENTS} />

        <PolicySection id="who" title="Who these terms are with">
          <p>
            These terms are between the parent or guardian making the booking and Coderra,
            operating from Jersey, Channel Islands, trading as Coderra Neurodiverse
            Computing. The contract is with the adult, not the student, and a booking can
            only be made by someone aged 18 or over with parental responsibility.
          </p>
        </PolicySection>

        <PolicySection id="booking" title="Booking and payment">
          <ul>
            <li>
              The introductory session is free and places you under no obligation to book
              anything further.
            </li>
            <li>
              Sessions are paid for in advance, either individually, as a block, or monthly.
              The price shown at the point of booking is the price you pay.
            </li>
            <li>
              Payment is taken through a third-party payment provider. We never see or store
              your card details.
            </li>
            <li>
              Prices may change, but never for sessions you have already paid for. We give at
              least one month’s notice of a change.
            </li>
          </ul>
        </PolicySection>

        <PolicySection id="cancelling" title="Cancelling and rescheduling">
          <ul>
            <li>
              One-to-one sessions cancelled with more than 24 hours’ notice are rescheduled
              or refunded in full.
            </li>
            <li>
              One-to-one sessions cancelled with less than 24 hours’ notice are normally
              charged, but tell us what happened — illness and genuinely difficult days are
              treated sympathetically, particularly where school anxiety is involved.
            </li>
            <li>
              Small-group sessions run to a fixed timetable and cannot be moved for an
              individual student. Materials and a short catch-up are always provided.
            </li>
            <li>
              If we cancel a session for any reason, it is rescheduled or refunded in full.
            </li>
          </ul>
        </PolicySection>

        <PolicySection id="attending" title="Attending sessions">
          <ul>
            <li>
              Students need a computer with a browser, a keyboard, and a working internet
              connection. A camera is not required.
            </li>
            <li>
              The online lesson expectations on the safeguarding page form part of these
              terms.
            </li>
            <li>
              We may end a session early, without refund, if a student’s behaviour makes it
              unsafe or impossible for others to learn. This is a last resort and a parent is
              always contacted afterwards.
            </li>
          </ul>
        </PolicySection>

        <PolicySection id="accounts" title="Accounts">
          <ul>
            <li>
              Parent accounts are created by the parent. Student accounts are created by us
              at a parent’s request and are always linked to a guardian.
            </li>
            <li>
              You are responsible for keeping your password to yourself. Tell us straight
              away if you think someone else has it.
            </li>
            <li>
              Lesson materials and code examples are provided for your child’s personal
              learning and may not be redistributed or resold.
            </li>
            <li>Code your child writes belongs to your child.</li>
          </ul>
        </PolicySection>

        <PolicySection id="expectations" title="What we do and do not promise">
          <p>
            We promise to teach your child well, to prepare properly, to tell you honestly
            how they are getting on, and to say so if we think another service would suit
            them better.
          </p>
          <p>
            We cannot promise a particular grade or outcome. This is an education service and
            not a medical, diagnostic or therapeutic one, and nothing we provide should be
            treated as clinical advice or as a substitute for support from your child’s
            school or health professionals.
          </p>
        </PolicySection>

        <PolicySection id="ending" title="Ending the arrangement">
          <p>
            You can stop at any time. There is no minimum term and no notice period beyond
            sessions already booked and paid for; anything paid for and not yet taught is
            refunded. We may end the arrangement if fees go unpaid, or in the rare case where
            we cannot teach a student safely, and we will always explain why.
          </p>
        </PolicySection>
      </PolicyBody>
    </>
  )
}
