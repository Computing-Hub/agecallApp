'use client'

import { useCallback, useEffect, useState } from 'react'
import { Badge, Button } from '@/components/ui'
import { CodeEditor } from './code-editor'
import { OutputPane } from './output-pane'
import { CoachPanel } from './coach-panel'
import { getPythonRunner, type RunResult } from '@/lib/runtime/python'
import { heuristicCoach } from '@/lib/ai/heuristic-coach'
import type { CoachReply } from '@/lib/ai'
import type { Activity, ActivityKind } from '@/lib/data/types'

/**
 * The lesson workspace: instructions on the left, editor in the middle, output below.
 *
 * Two decisions worth stating:
 *
 *  1. The Python runner and the Code Coach both run in the browser. Student code
 *     never reaches the server, and asking for a hint costs no network round trip —
 *     which matters because a hint you have to wait for is a hint you stop asking for.
 *  2. Progress is saved through a Server Action that re-checks the session. The
 *     client decides when to save; it does not decide whether it is allowed to.
 */

const STEP_LABEL: Record<ActivityKind, string> = {
  WATCH: 'Watch',
  TRY: 'Try',
  MODIFY: 'Modify',
  DEBUG: 'Debug',
  CREATE: 'Create',
}

export type SaveProgress = (input: {
  activityId: string
  code: string
  completed: boolean
}) => Promise<{ ok: boolean }>

export function LessonWorkspace({
  activity,
  stepNumber,
  totalSteps,
  savedCode,
  alreadyComplete,
  saveProgress,
  onStepComplete,
}: {
  activity: Activity
  stepNumber: number
  totalSteps: number
  savedCode: string | null
  alreadyComplete: boolean
  saveProgress: SaveProgress
  onStepComplete: () => void
}) {
  const starting = savedCode ?? activity.starterCode ?? ''
  const [code, setCode] = useState(starting)
  const [result, setResult] = useState<RunResult | null>(null)
  const [running, setRunning] = useState(false)
  const [attempts, setAttempts] = useState(0)
  const [hintsUsed, setHintsUsed] = useState(0)
  const [coachReply, setCoachReply] = useState<CoachReply | null>(null)
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'failed'>('idle')
  const [done, setDone] = useState(alreadyComplete)

  // Moving to another step resets the workspace to that step's starter code.
  useEffect(() => {
    setCode(savedCode ?? activity.starterCode ?? '')
    setResult(null)
    setAttempts(0)
    setHintsUsed(0)
    setCoachReply(null)
    setSaveState('idle')
    setDone(alreadyComplete)
  }, [activity.id, activity.starterCode, savedCode, alreadyComplete])

  const matchedExpected =
    result !== null &&
    !result.error &&
    (activity.expectedOutput === null ||
      activity.expectedOutput === undefined ||
      result.output.join('\n').trim() === activity.expectedOutput.trim())

  const run = useCallback(async () => {
    setRunning(true)
    setCoachReply(null)
    try {
      const next = await getPythonRunner().run(code)
      setResult(next)
      setAttempts((value) => value + 1)
      // A new run means a fresh conversation with the coach.
      setHintsUsed(0)
    } finally {
      setRunning(false)
    }
  }, [code])

  const askCoach = useCallback(async () => {
    const reply = await heuristicCoach.respond({
      instructions: activity.instructions,
      concepts: activity.concepts,
      source: code,
      lastError: result?.error
        ? {
            kind: result.error.kind,
            message: result.error.message,
            line: result.error.line,
          }
        : null,
      lastOutput: result?.output ?? [],
      expectedOutput: activity.expectedOutput ?? null,
      attempts,
      hintsUsed,
    })
    setCoachReply(reply)
    setHintsUsed((value) => value + 1)
  }, [activity, code, result, attempts, hintsUsed])

  async function markDone() {
    setSaveState('saving')
    const outcome = await saveProgress({ activityId: activity.id, code, completed: true })
    if (outcome.ok) {
      setSaveState('saved')
      setDone(true)
      onStepComplete()
    } else {
      setSaveState('failed')
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:items-start">
      {/* LEFT: instructions */}
      <section aria-labelledby="activity-heading" className="lg:sticky lg:top-6">
        <div className="rounded-card border-2 border-line bg-surface p-6">
          <Badge>
            Step {stepNumber} of {totalSteps} · {STEP_LABEL[activity.kind]}
          </Badge>
          <h2 id="activity-heading" className="mt-4 text-xl font-bold text-ink">
            {activity.title}
          </h2>
          {/* Paragraphs, not one wall of text — one instruction at a time. */}
          <div className="mt-3 space-y-3 text-ink-soft prose-measure">
            {activity.instructions.split('\n\n').map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
          </div>

          {activity.expectedOutput ? (
            <div className="mt-5 rounded-xl border border-line bg-surface-subtle p-4">
              <p className="text-sm font-bold uppercase tracking-wide text-ink-muted">
                This step is looking for
              </p>
              <pre className="mt-1.5 overflow-x-auto font-mono text-sm text-ink">
                <code>{activity.expectedOutput}</code>
              </pre>
            </div>
          ) : null}

          {done ? (
            <p className="mt-5 rounded-xl border-2 border-brand bg-brand-soft p-4 font-semibold text-brand-strong">
              You have finished this step. You can keep playing with it as long as you like.
            </p>
          ) : null}
        </div>
      </section>

      {/* CENTRE / BELOW: editor, controls, output */}
      <div className="grid gap-5">
        <CodeEditor
          value={code}
          onChange={setCode}
          errorLine={result?.error?.line ?? null}
          label={`step_${stepNumber}.py`}
        />

        <div className="flex flex-wrap gap-3">
          <Button type="button" onClick={run} disabled={running} size="lg">
            {running ? 'Running…' : 'Run'}
          </Button>
          <Button
            type="button"
            tone="quiet"
            onClick={() => {
              setCode(activity.starterCode ?? '')
              setResult(null)
              setCoachReply(null)
            }}
          >
            Reset
          </Button>
          <Button type="button" tone="secondary" onClick={askCoach}>
            {hintsUsed === 0 ? 'Hint' : 'Another hint'}
          </Button>
          <Button
            type="button"
            tone="quiet"
            onClick={() =>
              setCoachReply({
                kind: 'orient',
                message:
                  'Asking for help is the right thing to do, not a last resort. Write down what you expected to happen and what happened instead, and bring both to your next session.',
                followUp:
                  'Your tutor would rather see a program that does not work than not see it at all.',
              })
            }
          >
            Ask for help
          </Button>
        </div>

        <CoachPanel reply={coachReply} hintsUsed={hintsUsed} onAskAgain={askCoach} />

        <OutputPane result={result} running={running} />

        {matchedExpected && activity.successNote ? (
          <div className="rounded-card border-2 border-brand bg-brand-soft p-5">
            <p className="font-bold text-brand-strong">That is it.</p>
            <p className="mt-1.5 text-ink-soft prose-measure">{activity.successNote}</p>
          </div>
        ) : null}

        <div className="flex flex-wrap items-center gap-4 border-t border-line pt-5">
          <Button
            type="button"
            onClick={markDone}
            disabled={saveState === 'saving' || done}
            size="lg"
          >
            {done
              ? 'Step finished'
              : saveState === 'saving'
                ? 'Saving…'
                : 'I have finished this step'}
          </Button>
          <p aria-live="polite" className="text-ink-soft">
            {saveState === 'failed'
              ? 'That did not save. Try again — nothing you typed has been lost.'
              : done
                ? 'Saved.'
                : 'Finish the step when you are ready. There is no timer.'}
          </p>
        </div>
      </div>
    </div>
  )
}
