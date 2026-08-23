import type { Metadata } from 'next'
import { AppShell } from '@/components/app-shell'
import { Badge, Callout, Card } from '@/components/ui'
import { requireRole } from '@/lib/auth/guards'
import { repository } from '@/lib/data'
import { formatPrice } from '@/lib/content/pricing'

export const metadata: Metadata = { title: 'Admin' }

function formatWhen(iso: string): string {
  return new Date(iso).toLocaleString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}

/**
 * The staff area.
 *
 * Two roles reach this page and they see different things: an ADMIN sees enquiries,
 * payments and the audit log; a TUTOR sees the teaching view only. The difference is
 * decided here, on the server, from the session — never from a prop or a query
 * parameter the browser could change.
 */
export default async function AdminPage() {
  const session = await requireRole(['ADMIN', 'TUTOR'])
  const isAdmin = session.role === 'ADMIN'

  const [students, parents, bookings, courses, sessions, enquiries] = await Promise.all([
    repository.listStudents(),
    repository.listParents(),
    repository.listBookings(),
    repository.listCourses(),
    repository.listUpcomingSessions(new Date().toISOString()),
    isAdmin ? repository.listEnquiries() : Promise.resolve([]),
  ])
  const auditEntries = isAdmin ? await repository.listAudit(20) : []

  const stats = [
    { label: 'Students', value: students.length },
    { label: 'Families', value: parents.length },
    { label: 'Bookings', value: bookings.length },
    { label: 'Courses', value: courses.length },
  ]

  return (
    <AppShell
      role={session.role}
      name={session.name}
      areaLabel={isAdmin ? 'Admin' : 'Tutor area'}
      links={[]}
    >
      <div className="mx-auto w-full max-w-6xl px-5 py-10 sm:px-8">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-bold tracking-tight text-ink">
            {isAdmin ? 'Admin' : 'Tutor area'}
          </h1>
          <Badge tone="neutral">Signed in as {session.role.toLowerCase()}</Badge>
        </div>
        <p className="mt-2 text-lg text-ink-soft prose-measure">
          {isAdmin
            ? 'Everything running through the service. Read-only in this prototype — the actions below are Phase 2.'
            : 'Your teaching view. Enquiries, payments and the audit log are admin-only and are not loaded for this account.'}
        </p>

        <section aria-labelledby="overview" className="mt-8">
          <h2 id="overview" className="sr-only">
            Overview
          </h2>
          <ul className="grid gap-4 sm:grid-cols-4">
            {stats.map((stat) => (
              <Card as="li" key={stat.label}>
                <p className="text-3xl font-bold text-ink">{stat.value}</p>
                <p className="mt-1 text-ink-muted">{stat.label}</p>
              </Card>
            ))}
          </ul>
        </section>

        <section aria-labelledby="capacity" className="mt-10">
          <h2 id="capacity" className="text-xl font-bold text-ink">
            Programme capacity
          </h2>
          <p className="mt-1.5 text-ink-soft">
            A group that is nearly full matters more than a full one — that is when to open
            the next slot.
          </p>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[44rem] border-collapse text-left">
              <caption className="sr-only">Upcoming sessions and remaining capacity</caption>
              <thead>
                <tr>
                  <th scope="col" className="border-b-2 border-line p-3 text-ink">When</th>
                  <th scope="col" className="border-b-2 border-line p-3 text-ink">Course</th>
                  <th scope="col" className="border-b-2 border-line p-3 text-ink">Format</th>
                  <th scope="col" className="border-b-2 border-line p-3 text-ink">Booked</th>
                  <th scope="col" className="border-b-2 border-line p-3 text-ink">Price</th>
                </tr>
              </thead>
              <tbody>
                {sessions.map((classSession) => {
                  const course = courses.find((c) => c.id === classSession.courseId)
                  const full = classSession.bookedCount >= classSession.capacity
                  return (
                    <tr key={classSession.id}>
                      <td className="border-b border-line p-3 text-ink-soft">
                        {formatWhen(classSession.startsAt)}
                      </td>
                      <td className="border-b border-line p-3 text-ink-soft">
                        {course?.title ?? (classSession.isIntro ? 'Introductory' : '—')}
                      </td>
                      <td className="border-b border-line p-3 text-ink-soft">
                        {classSession.format === 'ONE_TO_ONE' ? 'One-to-one' : 'Small group'}
                      </td>
                      <td className="border-b border-line p-3">
                        <Badge tone={full ? 'accent' : 'neutral'}>
                          {classSession.bookedCount} of {classSession.capacity}
                        </Badge>
                      </td>
                      <td className="border-b border-line p-3 text-ink-soft">
                        {formatPrice(classSession.priceMinor, classSession.currency)}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </section>

        <section aria-labelledby="students" className="mt-10">
          <h2 id="students" className="text-xl font-bold text-ink">
            Students
          </h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {students.map((student) => (
              <Card as="li" key={student.id}>
                <p className="font-bold text-ink">{student.firstName}</p>
                <p className="mt-1 text-ink-soft">
                  {student.yearGroup ?? 'Year not given'}
                  {student.approxAge ? ` · age ${student.approxAge}` : ''}
                </p>
                <p className="mt-2 text-sm text-ink-muted">
                  {student.userId ? 'Has a sign-in' : 'No account yet'}
                </p>
              </Card>
            ))}
          </ul>
          <Callout title="Learning preferences are not listed here" tone="neutral">
            <p>
              They are opened one student at a time, by the tutor assigned to them, and every
              opening is recorded in the audit log. A list view would make the most sensitive
              information in the system the easiest thing to browse.
            </p>
          </Callout>
        </section>

        {isAdmin ? (
          <>
            <section aria-labelledby="enquiries" className="mt-10">
              <h2 id="enquiries" className="text-xl font-bold text-ink">
                Recent enquiries
              </h2>
              {enquiries.length === 0 ? (
                <Card className="mt-4">
                  <p className="text-ink-soft">Nothing new.</p>
                </Card>
              ) : (
                <ul className="mt-4 grid gap-3">
                  {enquiries.slice(0, 8).map((enquiry) => (
                    <Card as="li" key={enquiry.id}>
                      <div className="flex flex-wrap items-baseline justify-between gap-3">
                        <p className="font-bold text-ink">{enquiry.parentName}</p>
                        <p className="text-sm text-ink-muted">
                          {new Date(enquiry.createdAt).toLocaleString('en-GB')}
                        </p>
                      </div>
                      <p className="mt-1 text-sm text-ink-muted">{enquiry.email}</p>
                      <p className="mt-2 text-ink-soft">{enquiry.message}</p>
                    </Card>
                  ))}
                </ul>
              )}
            </section>

            <section aria-labelledby="audit" className="mt-10">
              <h2 id="audit" className="text-xl font-bold text-ink">
                Audit log
              </h2>
              <p className="mt-1.5 text-ink-soft">
                Consequential actions, including every time a child’s learning preferences
                are opened.
              </p>
              {auditEntries.length === 0 ? (
                <Card className="mt-4">
                  <p className="text-ink-soft">
                    Nothing recorded since the server last restarted.
                  </p>
                </Card>
              ) : (
                <ul className="mt-4 divide-y divide-line border-y border-line">
                  {auditEntries.map((entry) => (
                    <li key={entry.id} className="flex flex-wrap gap-x-4 gap-y-1 py-2.5">
                      <span className="font-mono text-sm text-ink-muted">
                        {new Date(entry.createdAt).toLocaleTimeString('en-GB')}
                      </span>
                      <span className="font-semibold text-ink">{entry.action}</span>
                      {entry.subject ? (
                        <span className="font-mono text-sm text-ink-soft">
                          {entry.subject}
                        </span>
                      ) : null}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </>
        ) : null}

        <Callout title="What Phase 2 adds here" tone="neutral">
          <ul className="space-y-1.5">
            <li>Creating and scheduling sessions rather than reading the seeded ones</li>
            <li>Recording attendance and writing tutor feedback</li>
            <li>Course and lesson authoring</li>
            <li>Marking payments as received, and issuing refunds</li>
            <li>Creating student accounts and linking them to a guardian</li>
          </ul>
        </Callout>
      </div>
    </AppShell>
  )
}
