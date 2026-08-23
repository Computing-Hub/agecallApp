import type { Metadata } from 'next'
import Link from 'next/link'
import { AppShell } from '@/components/app-shell'
import { Badge, Callout, Card } from '@/components/ui'
import { requireParentProfile } from '@/lib/auth/guards'
import { repository } from '@/lib/data'
import { getStudentOverview } from '@/lib/services/progress'
import { formatPrice } from '@/lib/content/pricing'
import type { Booking, ClassSession } from '@/lib/data/types'

export const metadata: Metadata = { title: 'Parent dashboard' }

function formatWhen(iso: string): string {
  return new Date(iso).toLocaleString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

/**
 * The parent's view of their own child.
 *
 * Every read here is scoped by guardianship: `listStudentsForParent` returns only
 * students this parent is a guardian of, and nothing on this page can list, count or
 * hint at any other family. There is deliberately no "how is my child doing compared
 * with the group" anywhere on it.
 */
export default async function ParentDashboardPage() {
  const { session, parent } = await requireParentProfile()

  const students = await repository.listStudentsForParent(parent.id)
  const bookings = await repository.listBookingsForParent(parent.id)
  const payments = await repository.listPaymentsForParent(parent.id)

  const now = new Date().toISOString()
  const sessionsById = new Map<string, ClassSession>()
  for (const booking of bookings) {
    const classSession = await repository.findSessionById(booking.sessionId)
    if (classSession) sessionsById.set(booking.sessionId, classSession)
  }

  const upcoming: { booking: Booking; session: ClassSession }[] = bookings
    .map((booking) => ({ booking, session: sessionsById.get(booking.sessionId) }))
    .filter(
      (entry): entry is { booking: Booking; session: ClassSession } =>
        entry.session !== undefined && entry.session.startsAt >= now,
    )
    .sort((a, b) => a.session.startsAt.localeCompare(b.session.startsAt))

  const perStudent = await Promise.all(
    students.map(async (student) => ({
      student,
      overview: await getStudentOverview(student.id),
      feedback: await repository.listFeedbackForStudent(student.id),
      attendance: await repository.listAttendanceForStudent(student.id),
      achievements: await repository.listStudentAchievements(student.id),
      preferences: await repository.findLearningPreference(student.id),
    })),
  )

  const allAchievements = await repository.listAchievements()

  return (
    <AppShell role="PARENT" name={session.name} areaLabel="Parent area" links={[]}>
      <div className="mx-auto w-full max-w-5xl px-5 py-10 sm:px-8">
        <h1 className="text-3xl font-bold tracking-tight text-ink">
          {parent.fullName.split(' ')[0]}’s dashboard
        </h1>
        <p className="mt-2 text-lg text-ink-soft prose-measure">
          Everything here is about your own children. You will never see another family’s
          information, and they will never see yours.
        </p>

        <section aria-labelledby="upcoming" className="mt-10">
          <h2 id="upcoming" className="text-xl font-bold text-ink">
            Upcoming sessions
          </h2>
          {upcoming.length === 0 ? (
            <Card className="mt-4">
              <p className="text-ink-soft">
                Nothing booked at the moment.{' '}
                <Link href="/book" className="font-semibold text-brand-strong underline">
                  Book a session
                </Link>
                .
              </p>
            </Card>
          ) : (
            <ul className="mt-4 grid gap-4">
              {upcoming.map(({ booking, session: classSession }) => {
                const student = students.find((s) => s.id === booking.studentId)
                return (
                  <Card as="li" key={booking.id}>
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <p className="font-bold text-ink">
                          {formatWhen(classSession.startsAt)}
                        </p>
                        <p className="mt-1 text-ink-soft">
                          {student?.firstName ?? 'Your child'} ·{' '}
                          {classSession.format === 'ONE_TO_ONE'
                            ? 'One-to-one'
                            : 'Small group'}{' '}
                          · {classSession.durationMinutes} minutes
                        </p>
                      </div>
                      <Badge tone={booking.status === 'CONFIRMED' ? 'brand' : 'neutral'}>
                        {booking.status === 'CONFIRMED' ? 'Confirmed' : 'Requested'}
                      </Badge>
                    </div>
                  </Card>
                )
              })}
            </ul>
          )}
        </section>

        {perStudent.map(
          ({ student, overview, feedback, attendance, achievements, preferences }) => {
            const present = attendance.filter(
              (record) => record.state === 'PRESENT' || record.state === 'LATE',
            ).length
            return (
              <section
                key={student.id}
                aria-labelledby={`student-${student.id}`}
                className="mt-12"
              >
                <h2 id={`student-${student.id}`} className="text-2xl font-bold text-ink">
                  {student.firstName}
                </h2>

                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <Card>
                    <h3 className="text-sm font-bold uppercase tracking-wide text-ink-muted">
                      Current programme
                    </h3>
                    <p className="mt-1.5 font-semibold text-ink">
                      {overview.currentLesson
                        ? overview.currentLesson.lesson.title
                        : 'Not started yet'}
                    </p>
                    {overview.currentLesson ? (
                      <>
                        <p className="mt-1 text-ink-soft">
                          Step {overview.currentLesson.currentStep} of{' '}
                          {overview.currentLesson.totalCount}
                        </p>
                        <p className="mt-3 text-sm text-ink-muted">
                          Progress is measured against {student.firstName} last week, not
                          against anyone else.
                        </p>
                      </>
                    ) : null}
                  </Card>

                  <Card>
                    <h3 className="text-sm font-bold uppercase tracking-wide text-ink-muted">
                      Attendance
                    </h3>
                    <p className="mt-1.5 font-semibold text-ink">
                      {attendance.length === 0
                        ? 'No sessions yet'
                        : `${present} of ${attendance.length} sessions attended`}
                    </p>
                    <p className="mt-3 text-sm text-ink-muted">
                      A missed session is not held against anyone. Tell us and we will catch
                      them up.
                    </p>
                  </Card>
                </div>

                <div className="mt-6 grid gap-4 lg:grid-cols-[1.3fr_1fr]">
                  <Card>
                    <h3 className="text-lg font-bold text-ink">Tutor feedback</h3>
                    {feedback.length === 0 ? (
                      <p className="mt-2 text-ink-soft">
                        Nothing yet — feedback appears after each one-to-one session.
                      </p>
                    ) : (
                      <ul className="mt-3 space-y-4">
                        {feedback.map((note) => (
                          <li key={note.id} className="border-l-4 border-brand pl-4">
                            <p className="text-sm font-semibold text-ink-muted">
                              {formatDate(note.createdAt)}
                            </p>
                            <p className="mt-1 text-ink-soft">
                              <span className="font-semibold text-ink">What went well: </span>
                              {note.wentWell}
                            </p>
                            {note.practise ? (
                              <p className="mt-1.5 text-ink-soft">
                                <span className="font-semibold text-ink">
                                  Worth practising:{' '}
                                </span>
                                {note.practise}
                              </p>
                            ) : null}
                          </li>
                        ))}
                      </ul>
                    )}
                  </Card>

                  <Card>
                    <h3 className="text-lg font-bold text-ink">Things they have done</h3>
                    {achievements.length === 0 ? (
                      <p className="mt-2 text-ink-soft">Nothing yet.</p>
                    ) : (
                      <ul className="mt-3 space-y-2">
                        {achievements.map((awarded) => {
                          const achievement = allAchievements.find(
                            (item) => item.id === awarded.achievementId,
                          )
                          if (!achievement) return null
                          return (
                            <li key={awarded.id} className="flex gap-2.5 text-ink-soft">
                              <span aria-hidden="true" className="text-brand-strong">
                                ✓
                              </span>
                              <span>
                                <span className="font-semibold text-ink">
                                  {achievement.title}
                                </span>{' '}
                                — {formatDate(awarded.awardedAt)}
                              </span>
                            </li>
                          )
                        })}
                      </ul>
                    )}
                  </Card>
                </div>

                {preferences ? (
                  <Callout title="What we have on record about how they learn" tone="neutral">
                    <p>
                      You told us: {preferences.reasonableAdjustments ?? 'no adjustments yet'}.
                    </p>
                    <p className="mt-2">
                      <Link
                        href="/parents/onboarding"
                        className="font-semibold text-brand-strong underline"
                      >
                        Update this
                      </Link>{' '}
                      whenever something changes — it is read before every session, and only
                      by your child’s tutor.
                    </p>
                  </Callout>
                ) : null}
              </section>
            )
          },
        )}

        <section aria-labelledby="payments" className="mt-12">
          <h2 id="payments" className="text-xl font-bold text-ink">
            Payments
          </h2>
          {payments.length === 0 ? (
            <Card className="mt-4">
              <p className="text-ink-soft">Nothing outstanding.</p>
            </Card>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[34rem] border-collapse text-left">
                <caption className="sr-only">Your payments</caption>
                <thead>
                  <tr>
                    <th scope="col" className="border-b-2 border-line p-3 text-ink">Date</th>
                    <th scope="col" className="border-b-2 border-line p-3 text-ink">Reference</th>
                    <th scope="col" className="border-b-2 border-line p-3 text-ink">Amount</th>
                    <th scope="col" className="border-b-2 border-line p-3 text-ink">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.map((payment) => (
                    <tr key={payment.id}>
                      <td className="border-b border-line p-3 text-ink-soft">
                        {formatDate(payment.createdAt)}
                      </td>
                      <td className="border-b border-line p-3 font-mono text-sm text-ink-soft">
                        {payment.providerRef ?? '—'}
                      </td>
                      <td className="border-b border-line p-3 text-ink-soft">
                        {formatPrice(payment.amountMinor, payment.currency)}
                      </td>
                      <td className="border-b border-line p-3">
                        <Badge tone={payment.status === 'PAID' ? 'brand' : 'accent'}>
                          {payment.status === 'PAID' ? 'Paid' : 'Awaiting payment'}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </AppShell>
  )
}
