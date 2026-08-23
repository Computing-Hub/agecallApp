import type { Metadata } from 'next'
import { ButtonLink, Callout, PageHeader, Section } from '@/components/ui'
import { CtaBand, ProgrammeCard } from '@/components/marketing/pieces'
import { PROGRAMMES } from '@/lib/content/programmes'

export const metadata: Metadata = {
  title: 'Programmes',
  description:
    'Three pathways — Explorer (9–12), Coder (12–16) and GCSE Computer Science support. Compare them and find the right starting point.',
}

const COMPARISON = [
  { label: 'Typical age', values: ['9–12', '12–16', 'Year 9 onwards'] },
  {
    label: 'Starting point',
    values: ['No experience needed', 'Some blocks or Python', 'Studying GCSE at school'],
  },
  {
    label: 'Main language',
    values: ['Scratch, then Python', 'Python', 'Python and pseudocode'],
  },
  {
    label: 'What success looks like',
    values: ['Wants to keep going', 'Designs their own program', 'Attempts every question'],
  },
] as const

export default function ProgrammesPage() {
  return (
    <>
      <PageHeader
        eyebrow="Find the right fit"
        title="Programmes"
        lead="Three pathways through the same subject. Age is where you start looking, not where you have to land — a lot of students sit between two, and the introductory session is how we decide."
      >
        <ButtonLink href="/book" size="lg">
          Book an introductory session
        </ButtonLink>
      </PageHeader>

      <Section>
        <ul className="grid gap-6 lg:grid-cols-3">
          {PROGRAMMES.map((programme) => (
            <ProgrammeCard key={programme.slug} programme={programme} />
          ))}
        </ul>
      </Section>

      <Section
        tone="subtle"
        title="Side by side"
        lead="The same four questions, answered for each pathway."
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[40rem] border-collapse text-left">
            <caption className="sr-only">
              Comparison of the Explorer, Coder and GCSE support programmes
            </caption>
            <thead>
              <tr>
                <th scope="col" className="border-b-2 border-line p-4 text-ink-muted">
                  <span className="sr-only">Question</span>
                </th>
                {PROGRAMMES.map((programme) => (
                  <th
                    key={programme.slug}
                    scope="col"
                    className="border-b-2 border-line p-4 text-lg font-bold text-ink"
                  >
                    {programme.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {COMPARISON.map((row) => (
                <tr key={row.label} className="odd:bg-surface">
                  <th
                    scope="row"
                    className="border-b border-line p-4 font-semibold text-ink-soft"
                  >
                    {row.label}
                  </th>
                  {row.values.map((value, index) => (
                    <td
                      key={`${row.label}-${PROGRAMMES[index]?.slug ?? index}`}
                      className="border-b border-line p-4 text-ink-soft"
                    >
                      {value}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <Callout title="Still not obvious?" tone="neutral">
          <p>
            That is normal, and it is not something you should have to work out from a
            website. Book the free half hour and we will tell you which one we would put your
            child in and why.
          </p>
        </Callout>
      </Section>

      <CtaBand
        title="Which one fits your child?"
        body="Thirty free minutes, one-to-one, and a straight answer at the end of it."
      />
    </>
  )
}
