import type { Metadata } from 'next'
import { Callout, PageHeader } from '@/components/ui'
import { submitEnquiry } from './actions'
import { ContactForm } from './contact-form'

export const metadata: Metadata = {
  title: 'Contact',
  description:
    'Ask a question about online Computer Science tuition for a neurodivergent learner. No obligation to book.',
}

export default function ContactPage() {
  return (
    <>
      <PageHeader
        eyebrow="Get in touch"
        title="Contact"
        lead="Ask anything before you commit to anything. A question is not a commitment, and we would rather answer it now than have you book something that turns out not to fit."
      />

      <div className="mx-auto grid w-full max-w-5xl gap-10 px-5 py-12 sm:px-8 lg:grid-cols-[1.3fr_1fr] lg:items-start">
        <ContactForm action={submitEnquiry} />

        <div className="grid gap-5">
          <Callout title="Things people often ask first" tone="neutral">
            <ul className="space-y-2">
              <li>“Does my child need a diagnosis?” — No, and we never ask for one.</li>
              <li>“Do they have to have their camera on?” — No, never.</li>
              <li>“What if they will not speak?” — That is fine. Chat counts.</li>
              <li>“Is it too late for GCSE?” — Usually not. Ask.</li>
            </ul>
          </Callout>

          <Callout title="Safeguarding concerns">
            <p>
              If you have a concern about a child’s immediate safety, contact the police or
              your local children’s services first. Then tell us and mark it urgent — we
              will act the same day.
            </p>
          </Callout>

          <Callout title="What happens to what you write" tone="neutral">
            <p>
              Your message and contact details are stored so we can reply, and deleted after
              12 months if the enquiry does not become a booking. We never pass them on.
            </p>
          </Callout>
        </div>
      </div>
    </>
  )
}
