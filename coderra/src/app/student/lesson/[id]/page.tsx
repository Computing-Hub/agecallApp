import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { AppShell } from '@/components/app-shell'
import { requireStudentProfile } from '@/lib/auth/guards'
import { getLessonProgress } from '@/lib/services/progress'
import { saveProgress } from './actions'
import { LessonClient } from './lesson-client'

export const metadata: Metadata = { title: 'Lesson' }

export default async function LessonPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { session, student } = await requireStudentProfile()
  const { id } = await params

  const progress = await getLessonProgress(student.id, id)
  if (!progress || progress.activities.length === 0) notFound()

  const savedCode: Record<string, string | null> = {}
  const completed: Record<string, boolean> = {}
  for (const activity of progress.activities) {
    const record = progress.records.get(activity.id)
    savedCode[activity.id] = record?.lastCode ?? null
    completed[activity.id] = record?.status === 'COMPLETED'
  }

  return (
    <AppShell
      role="STUDENT"
      name={session.name}
      areaLabel="Your learning"
      links={[{ href: '/student/dashboard', label: 'Dashboard' }]}
    >
      <div className="mx-auto w-full max-w-6xl px-5 py-8 sm:px-8">
        <Link
          href="/student/dashboard"
          className="inline-flex min-h-11 items-center text-ink-soft underline underline-offset-4"
        >
          ← Back to your dashboard
        </Link>

        <h1 className="mt-4 text-3xl font-bold tracking-tight text-ink">
          {progress.lesson.title}
        </h1>
        <p className="mt-2 max-w-3xl text-lg text-ink-soft prose-measure">
          {progress.lesson.mission}
        </p>
        <p className="mt-3 font-semibold text-ink">
          {progress.completedCount} of {progress.totalCount} steps finished
        </p>

        <div className="mt-8">
          <LessonClient
            activities={progress.activities}
            savedCode={savedCode}
            completed={completed}
            startIndex={Math.max(0, progress.currentStep - 1)}
            saveProgress={saveProgress}
          />
        </div>
      </div>
    </AppShell>
  )
}
