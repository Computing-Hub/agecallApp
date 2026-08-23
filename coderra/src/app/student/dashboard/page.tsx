import type { Metadata } from 'next'
import Link from 'next/link'
import { AppShell } from '@/components/app-shell'
import { Badge, ButtonLink, Card } from '@/components/ui'
import { requireStudentProfile } from '@/lib/auth/guards'
import { repository } from '@/lib/data'
import { getStudentOverview } from '@/lib/services/progress'
import { TEACHING_CYCLE } from '@/lib/content/teaching'
import type { ActivityKind } from '@/lib/data/types'

export const metadata: Metadata = { title: 'Your dashboard' }

const STEP_LABEL: Record<ActivityKind, string> = {
  WATCH: 'Watch',
  TRY: 'Try',
  MODIFY: 'Modify',
  DEBUG: 'Debug',
  CREATE: 'Create',
}

/**
 * One screen, one obvious thing to do.
 *
 * There is no leaderboard here and there never will be. Progress is shown as
 * "step 2 of 5" against this student's own lesson, because the only useful
 * comparison is with where they were last week.
 */
export default async function StudentDashboardPage() {
  const { session, student } = await requireStudentProfile()
  const overview = await getStudentOverview(student.id)
  const [achievements, awarded] = await Promise.all([
    repository.listAchievements(),
    repository.listStudentAchievements(student.id),
  ])

  const earned = new Set(awarded.map((a) => a.achievementId))
  const current = overview.currentLesson

  return (
    <AppShell role="STUDENT" name={session.name} areaLabel="Your learning" links={[]}>
      <div className="mx-auto w-full max-w-5xl px-5 py-10 sm:px-8">
        <h1 className="text-3xl font-bold tracking-tight text-ink">
          Welcome back, {student.firstName}
        </h1>

        {current ? (
          <>
            <section aria-labelledby="mission" className="mt-8">
              <Card className="border-2 border-brand">
                <Badge>Today’s mission</Badge>
                <h2 id="mission" className="mt-4 text-2xl font-bold text-ink">
                  {current.lesson.title}
                </h2>
                <p className="mt-2 text-lg text-ink-soft prose-measure">
                  {current.lesson.mission}
                </p>

                <div className="mt-6">
                  <p className="font-semibold text-ink">
                    Step {current.currentStep} of {current.totalCount}
                  </p>
                  {/* The bar is decoration; the sentence above it is the real status. */}
                  <div
                    aria-hidden="true"
                    className="mt-2 h-3 w-full overflow-hidden rounded-full bg-surface-sunken"
                  >
                    <div
                      className="h-full rounded-full bg-brand"
                      style={{
                        width: `${Math.round((current.completedCount / Math.max(1, current.totalCount)) * 100)}%`,
                      }}
                    />
                  </div>
                </div>

                <ol className="mt-6 grid gap-2.5">
                  {current.activities.map((activity, index) => {
                    const record = current.records.get(activity.id)
                    const done = record?.status === 'COMPLETED'
                    const isCurrent = index + 1 === current.currentStep && !current.isComplete
                    const cycle = TEACHING_CYCLE[index]
                    return (
                      <li key={activity.id}>
                        <div
                          className={`flex items-center gap-3 rounded-xl border-2 p-3.5 ${
                            isCurrent
                              ? 'border-brand bg-brand-soft'
                              : 'border-line bg-surface'
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            className={`grid h-9 w-9 shrink-0 place-items-center rounded-full font-bold ${
                              done
                                ? 'bg-brand text-white'
                                : 'border-2 border-line-strong text-ink-muted'
                            }`}
                          >
                            {done ? '✓' : index + 1}
                          </span>
                          <span className="flex-1">
                            <span className="block font-semibold text-ink">
                              Step {index + 1} — {STEP_LABEL[activity.kind]}
                            </span>
                            <span className="block text-sm text-ink-soft">
                              {cycle?.description ?? activity.title}
                            </span>
                          </span>
                          <span className="text-sm font-semibold text-ink-muted">
                            {done ? 'Done' : isCurrent ? 'Next' : ''}
                          </span>
                        </div>
                      </li>
                    )
                  })}
                </ol>

                <ButtonLink
                  href={`/student/lesson/${current.lesson.id}`}
                  size="lg"
                  className="mt-7 w-full sm:w-auto"
                >
                  {current.completedCount === 0
                    ? 'Start the lesson'
                    : current.isComplete
                      ? 'Look at it again'
                      : `Carry on from step ${current.currentStep}`}
                </ButtonLink>
              </Card>
            </section>

            <section aria-labelledby="around" className="mt-10">
              <h2 id="around" className="text-xl font-bold text-ink">
                Where this sits
              </h2>
              <ul className="mt-4 grid gap-4 sm:grid-cols-3">
                <Card as="li">
                  <p className="text-sm font-bold uppercase tracking-wide text-ink-muted">
                    Last time
                  </p>
                  <p className="mt-1.5 font-semibold text-ink">
                    {overview.previousLesson?.title ?? 'This is your first lesson'}
                  </p>
                  {overview.previousLesson?.hasContent ? (
                    <Link
                      href={`/student/lesson/${overview.previousLesson.id}`}
                      className="mt-2 inline-flex min-h-10 items-center text-brand-strong underline"
                    >
                      Look at it again
                    </Link>
                  ) : null}
                </Card>
                <Card as="li" className="border-2 border-brand">
                  <p className="text-sm font-bold uppercase tracking-wide text-brand-strong">
                    Now
                  </p>
                  <p className="mt-1.5 font-semibold text-ink">{current.lesson.title}</p>
                  <p className="mt-2 text-sm text-ink-soft">
                    Step {current.currentStep} of {current.totalCount}
                  </p>
                </Card>
                <Card as="li">
                  <p className="text-sm font-bold uppercase tracking-wide text-ink-muted">
                    Coming up
                  </p>
                  <p className="mt-1.5 font-semibold text-ink">
                    {overview.nextLesson?.title ?? 'Your tutor will set the next one'}
                  </p>
                  <p className="mt-2 text-sm text-ink-soft">
                    No need to look at this yet.
                  </p>
                </Card>
              </ul>
            </section>
          </>
        ) : (
          <Card className="mt-8">
            <h2 className="text-xl font-bold text-ink">Nothing set just yet</h2>
            <p className="mt-2 text-ink-soft">
              Your tutor will put a lesson here before your next session. There is nothing
              you need to do in the meantime.
            </p>
          </Card>
        )}

        <section aria-labelledby="achievements" className="mt-10">
          <h2 id="achievements" className="text-xl font-bold text-ink">
            Things you have done
          </h2>
          <p className="mt-1.5 text-ink-soft">
            These are about effort, not speed, and nobody else can see them.
          </p>
          <ul className="mt-4 grid gap-4 sm:grid-cols-2">
            {achievements.map((achievement) => {
              const has = earned.has(achievement.id)
              return (
                <Card
                  as="li"
                  key={achievement.id}
                  /* Not-yet-earned is shown with a dashed border and a label rather
                     than reduced opacity — dimming text fails contrast, and the one
                     person who must be able to read this is the student. */
                  className={
                    has
                      ? 'border-2 border-brand'
                      : 'border-2 border-dashed border-line-strong bg-surface-subtle'
                  }
                >
                  <div className="flex items-start gap-3">
                    <span
                      aria-hidden="true"
                      className={`grid h-10 w-10 shrink-0 place-items-center rounded-full text-lg ${
                        has
                          ? 'bg-brand text-white'
                          : 'border-2 border-line-strong bg-surface text-ink-soft'
                      }`}
                    >
                      {has ? '✓' : '·'}
                    </span>
                    <div>
                      <p className="font-bold text-ink">{achievement.title}</p>
                      <p className="mt-0.5 text-sm text-ink-soft">
                        {achievement.description}
                      </p>
                      <p className="mt-1.5 text-sm font-semibold text-ink-muted">
                        {has ? 'Done' : 'Not yet — there is no hurry'}
                      </p>
                    </div>
                  </div>
                </Card>
              )
            })}
          </ul>
        </section>
      </div>
    </AppShell>
  )
}
