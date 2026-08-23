import type { Metadata } from 'next'
import { PageHeader } from '@/components/ui'
import {
  PolicyBody,
  PolicyContents,
  PolicySection,
  PolicyStatus,
} from '@/components/marketing/policy'

export const metadata: Metadata = {
  title: 'Safeguarding',
  description:
    'Safeguarding policy, online lesson expectations, recording policy, communication policy and parental consent for Coderra Neurodiverse Computing.',
}

const CONTENTS = [
  { id: 'commitment', title: 'Our commitment' },
  { id: 'expectations', title: 'Online lesson expectations' },
  { id: 'communication', title: 'Communication policy' },
  { id: 'recording', title: 'Recording policy' },
  { id: 'consent', title: 'Parent and guardian consent' },
  { id: 'concerns', title: 'Raising a concern' },
] as const

export default function SafeguardingPage() {
  return (
    <>
      <PageHeader
        eyebrow="Policies"
        title="Safeguarding"
        lead="This service teaches children, so safeguarding shapes how the product is built, not just what the policy document says."
      />
      <PolicyBody>
        <PolicyStatus note="These pages set out how the service is designed to operate. They must be reviewed by the business owner, and where appropriate by a safeguarding lead, before the service takes bookings." />

        <PolicyContents items={CONTENTS} />

        <PolicySection id="commitment" title="Our commitment">
          <p>
            The welfare of the children we teach comes before every other consideration,
            including convenience, growth and cost. Everyone teaching for Coderra
            Neurodiverse Computing holds a current enhanced background check and current
            safeguarding training, and the status and date of both are published on the tutor
            page.
          </p>
          <p>
            The strongest safeguarding control we have is structural: features that could be
            misused simply do not exist in this platform. There is no private messaging
            between a tutor and a child, no ability for one family to see another family’s
            details, and no mechanism for a student account to contact anyone.
          </p>
        </PolicySection>

        <PolicySection id="expectations" title="Online lesson expectations">
          <ul>
            <li>Lessons take place at a scheduled time using an agreed video platform.</li>
            <li>
              A parent or guardian must be contactable at home for the duration of a session
              with a student under 16, and is welcome to be in the room at any point.
            </li>
            <li>
              Students may keep their camera off. This is never questioned and never affects
              how a student is taught.
            </li>
            <li>
              Students may respond by speaking, typing in the lesson chat, or sharing their
              screen. Nobody is cold-called.
            </li>
            <li>
              A student may take a short break during a session without giving a reason.
            </li>
            <li>
              Sessions take place in a shared living space rather than a bedroom wherever
              that is practical.
            </li>
            <li>
              A one-to-one session will not start if the tutor cannot verify that a
              responsible adult is aware the session is taking place.
            </li>
          </ul>
        </PolicySection>

        <PolicySection id="communication" title="Communication policy">
          <ul>
            <li>
              All written communication about a student goes to the parent or guardian’s
              registered email address.
            </li>
            <li>
              There is no direct tutor-to-child messaging feature in this platform, and the
              tutor will not communicate with a student through personal accounts, social
              media, gaming platforms or any other private channel.
            </li>
            <li>
              Lesson chat exists only during a live session and is not a private channel.
            </li>
            <li>
              If a student writes something in a lesson that raises a safeguarding concern,
              the tutor records it and follows the escalation process below.
            </li>
          </ul>
        </PolicySection>

        <PolicySection id="recording" title="Recording policy">
          <ul>
            <li>Lessons are not recorded by default.</li>
            <li>
              Where a recording would genuinely help a specific student — for example so they
              can re-watch a demonstration — it is agreed in writing with the parent or
              guardian in advance, and the student is told before recording starts.
            </li>
            <li>
              Where a recording is made, it captures the shared screen and audio only, is
              shared with that family alone, and is deleted within an agreed period.
            </li>
            <li>
              Students and parents may not record sessions without the tutor’s written
              agreement, which protects other students in a group.
            </li>
          </ul>
        </PolicySection>

        <PolicySection id="consent" title="Parent and guardian consent">
          <p>
            A student record cannot exist in this system without a linked parent or guardian,
            and consent is recorded with the date it was given rather than as a box that
            disappears after submission. Consent covers taking part in sessions, the
            educational information we hold, and any agreed recording. It can be withdrawn at
            any time by contacting us.
          </p>
          <p>
            Accounts for students under 13 are created by staff at a parent’s request. There
            is no self-service sign-up for children.
          </p>
        </PolicySection>

        <PolicySection id="concerns" title="Raising a concern">
          <p>
            If you have any concern about a child’s welfare in connection with this service,
            contact us immediately through the contact page and mark your message urgent. A
            concern about the immediate safety of a child should always go to the police or
            to local children’s services first — please do that before contacting us.
          </p>
          <p>
            Concerns raised with us are recorded, acted on the same day where possible, and
            referred to the relevant local safeguarding authority when the threshold for
            referral is met. We will not delay a referral in order to investigate internally.
          </p>
        </PolicySection>
      </PolicyBody>
    </>
  )
}
