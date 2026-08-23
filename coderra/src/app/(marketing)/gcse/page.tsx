import type { Metadata } from 'next'
import { ProgrammePage } from '@/components/marketing/programme-page'
import { Callout, Card, Section } from '@/components/ui'
import { EXAM_BOARDS } from '@/lib/content/programmes'

export const metadata: Metadata = {
  title: 'GCSE Computer Science support',
  description:
    'Targeted GCSE Computer Science support: programming, algorithms, systems, networks, exam technique and the confidence to attempt the programming task.',
}

export default function GcsePage() {
  return (
    <ProgrammePage
      slug="gcse"
      sample={{
        label: 'exam_style_question.py',
        code: `# Trace this. What is printed, and why?
total = 0
for i in range(1, 6):
    if i % 2 == 0:
        total = total + i

print(total)`,
        caption:
          'A trace question of the kind that costs marks in the exam. We practise writing the trace table out, not just guessing the answer.',
      }}
      extra={
        <Section
          title="Built for both exam boards"
          lead="The specifications overlap heavily, so sessions are planned around your child’s board rather than a generic syllabus."
        >
          <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
            <div>
              <ul className="flex gap-3">
                {EXAM_BOARDS.map((board) => (
                  <li key={board}>
                    <Card className="text-center">
                      <p className="text-xl font-bold text-ink">{board}</p>
                      <p className="mt-1 text-sm text-ink-muted">Supported</p>
                    </Card>
                  </li>
                ))}
              </ul>
              <p className="mt-6 text-lg text-ink-soft prose-measure">
                Tell us the board and the exam date at the introductory session. Where the
                two specifications genuinely differ — pseudocode conventions, the detail
                expected on networks — we teach your child’s version, not an average of both.
              </p>
            </div>
            <Callout title="Where marks are actually lost">
              <p>
                In our experience it is rarely the content. It is running out of time on the
                programming task, writing an answer that is correct but not in the shape the
                mark scheme wants, and losing the thread halfway through a trace. All three
                are teachable, and all three respond quickly to practice.
              </p>
            </Callout>
          </div>
        </Section>
      }
    />
  )
}
