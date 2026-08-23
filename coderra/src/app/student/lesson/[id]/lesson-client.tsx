'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { LessonWorkspace, type SaveProgress } from '@/components/learn/lesson-workspace'
import type { Activity } from '@/lib/data/types'

/**
 * Step navigation.
 *
 * Steps are freely navigable in both directions. A student who wants to look at the
 * demonstration again halfway through the Create step should not have to finish
 * anything first — pacing belongs to them.
 */
export function LessonClient({
  activities,
  savedCode,
  completed,
  startIndex,
  saveProgress,
}: {
  activities: Activity[]
  savedCode: Record<string, string | null>
  completed: Record<string, boolean>
  startIndex: number
  saveProgress: SaveProgress
}) {
  const router = useRouter()
  const [index, setIndex] = useState(startIndex)
  const [localComplete, setLocalComplete] = useState(completed)

  const activity = activities[index]
  if (!activity) return null

  function goTo(next: number) {
    setIndex(Math.max(0, Math.min(activities.length - 1, next)))
    // Focus lands on the heading of the new step rather than staying where it was.
    requestAnimationFrame(() => {
      document.getElementById('activity-heading')?.scrollIntoView({ block: 'start' })
    })
  }

  return (
    <>
      <nav aria-label="Lesson steps" className="mb-6">
        <ol className="flex flex-wrap gap-2">
          {activities.map((item, itemIndex) => {
            const isCurrent = itemIndex === index
            const isDone = localComplete[item.id]
            return (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => goTo(itemIndex)}
                  aria-current={isCurrent ? 'step' : undefined}
                  className={`inline-flex min-h-11 items-center gap-2 rounded-xl border-2 px-4 py-2 font-semibold ${
                    isCurrent
                      ? 'border-brand bg-brand text-white'
                      : isDone
                        ? 'border-brand bg-brand-soft text-brand-strong'
                        : 'border-line bg-surface text-ink-soft hover:bg-surface-subtle'
                  }`}
                >
                  <span aria-hidden="true">{isDone && !isCurrent ? '✓' : itemIndex + 1}</span>
                  <span>{item.title}</span>
                  {isDone ? <span className="sr-only">(finished)</span> : null}
                </button>
              </li>
            )
          })}
        </ol>
      </nav>

      <LessonWorkspace
        key={activity.id}
        activity={activity}
        stepNumber={index + 1}
        totalSteps={activities.length}
        savedCode={savedCode[activity.id] ?? null}
        alreadyComplete={Boolean(localComplete[activity.id])}
        saveProgress={saveProgress}
        onStepComplete={() => {
          setLocalComplete((previous) => ({ ...previous, [activity.id]: true }))
          router.refresh()
        }}
      />

      <div className="mt-8 flex flex-wrap justify-between gap-3 border-t border-line pt-6">
        <button
          type="button"
          onClick={() => goTo(index - 1)}
          disabled={index === 0}
          className="inline-flex min-h-12 items-center rounded-xl border-2 border-line bg-surface px-5 py-3 font-semibold text-ink disabled:opacity-50"
        >
          ← Previous step
        </button>
        <button
          type="button"
          onClick={() => goTo(index + 1)}
          disabled={index === activities.length - 1}
          className="inline-flex min-h-12 items-center rounded-xl border-2 border-brand bg-brand px-5 py-3 font-semibold text-white disabled:opacity-50"
        >
          Next step →
        </button>
      </div>
    </>
  )
}
