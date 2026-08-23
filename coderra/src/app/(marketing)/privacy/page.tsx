import type { Metadata } from 'next'
import { PageHeader } from '@/components/ui'
import {
  PolicyBody,
  PolicyContents,
  PolicySection,
  PolicyStatus,
} from '@/components/marketing/policy'

export const metadata: Metadata = {
  title: 'Privacy',
  description:
    'What information Coderra Neurodiverse Computing collects about students and parents, why, who can see it, and how to have it removed.',
}

const CONTENTS = [
  { id: 'principle', title: 'The short version' },
  { id: 'collect', title: 'What we collect' },
  { id: 'not-collect', title: 'What we deliberately do not collect' },
  { id: 'access', title: 'Who can see it' },
  { id: 'keep', title: 'How long we keep it' },
  { id: 'rights', title: 'Your rights' },
] as const

export default function PrivacyPage() {
  return (
    <>
      <PageHeader
        eyebrow="Policies"
        title="Privacy"
        lead="The safest information is the information nobody collected. This page is specific about what we hold, because vagueness in a children’s service is not acceptable."
      />
      <PolicyBody>
        <PolicyStatus note="This describes how the system is designed to handle information. It must be reviewed against the Data Protection (Jersey) Law and UK GDPR by the business owner before launch." />

        <PolicyContents items={CONTENTS} />

        <PolicySection id="principle" title="The short version">
          <p>
            We collect what a tutor needs in order to teach your child well, and the minimum
            needed to take a booking and a payment. We do not collect medical information. We
            do not sell anything to anyone, and we do not use your child’s information to
            train anything.
          </p>
        </PolicySection>

        <PolicySection id="collect" title="What we collect">
          <ul>
            <li>
              <strong>Parent or guardian:</strong> name, email address, optional phone number,
              and the country you are in — the last of these only so we can show payment
              methods that will actually work and get the timezone right.
            </li>
            <li>
              <strong>Student:</strong> first name, school year or approximate age. A surname
              is not required to teach a child to code, so we do not ask for one.
            </li>
            <li>
              <strong>Learning preferences:</strong> the answers you choose to give in the
              onboarding questionnaire — what helps your child concentrate, whether they
              prefer spoken or written instructions, what they enjoy, what they find hard, and
              any adjustments that would help. Every question is optional.
            </li>
            <li>
              <strong>Learning records:</strong> which lessons and activities have been
              completed, the code your child wrote in an activity, attendance, and short
              tutor feedback.
            </li>
            <li>
              <strong>Bookings and payments:</strong> what was booked, when, and the amount
              and status of a payment. Card details are handled entirely by the payment
              provider and never reach our systems.
            </li>
          </ul>
        </PolicySection>

        <PolicySection id="not-collect" title="What we deliberately do not collect">
          <ul>
            <li>Diagnoses, or whether a diagnosis exists at all.</li>
            <li>Medical records, medication, or clinical notes of any kind.</li>
            <li>EHCPs, school SEND records or educational psychology reports.</li>
            <li>A student’s date of birth, unless you choose to give it.</li>
            <li>Home address, beyond the country, unless invoicing requires it.</li>
          </ul>
          <p>
            If you want to tell the tutor something about a diagnosis because it helps them
            teach, you are welcome to — but it is never asked for and never required, and the
            questionnaire is deliberately written to ask about teaching rather than labels.
          </p>
        </PolicySection>

        <PolicySection id="access" title="Who can see it">
          <ul>
            <li>
              <strong>You</strong> can see everything we hold about your own child.
            </li>
            <li>
              <strong>Your child’s tutor</strong> can see their learning preferences,
              progress and feedback.
            </li>
            <li>
              <strong>Administrators</strong> can see bookings, payments and account details
              in order to run the service.
            </li>
            <li>
              <strong>Nobody else.</strong> Other parents and other students cannot see any
              of it. The system never lists one family’s information to another.
            </li>
          </ul>
          <p>
            Access to learning preferences is recorded in an audit log, so it is possible to
            answer the question “who looked at this, and when?”.
          </p>
        </PolicySection>

        <PolicySection id="keep" title="How long we keep it">
          <ul>
            <li>Enquiries that do not become bookings: 12 months.</li>
            <li>
              Learning records and preferences: while your child is taught by us, and for 12
              months afterwards so we can help if they return.
            </li>
            <li>
              Financial records: as long as tax and accounting law requires, which is longer
              than we would otherwise keep anything.
            </li>
            <li>Audit logs: 24 months.</li>
          </ul>
        </PolicySection>

        <PolicySection id="rights" title="Your rights">
          <p>
            You can ask to see everything we hold about you or your child, ask us to correct
            it, or ask us to delete it. Learning preferences are stored separately from the
            rest of the record specifically so they can be deleted on their own if that is
            what you want, without ending your child’s enrolment.
          </p>
          <p>
            Ask through the contact page. We will respond within one month, and normally much
            sooner.
          </p>
        </PolicySection>
      </PolicyBody>
    </>
  )
}
