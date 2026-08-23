'use client'

import type { CoachReply } from '@/lib/ai'

const KIND_LABEL: Record<CoachReply['kind'], string> = {
  orient: 'Where to look',
  question: 'A question for you',
  hint: 'A hint',
  explain: 'What this error means',
  encourage: 'That is working',
}

/**
 * Code Coach output.
 *
 * Labelled by what kind of help it is, so a student can see that they are being
 * asked a question rather than handed an answer — and so the escalation is visible
 * rather than feeling arbitrary.
 */
export function CoachPanel({
  reply,
  hintsUsed,
  onAskAgain,
}: {
  reply: CoachReply | null
  hintsUsed: number
  onAskAgain: () => void
}) {
  if (!reply) return null

  return (
    <div
      className="rounded-card border-2 border-accent/40 bg-accent-soft p-5"
      aria-live="polite"
    >
      <p className="text-sm font-bold uppercase tracking-wide text-accent">
        Code Coach · {KIND_LABEL[reply.kind]}
      </p>
      <p className="mt-2 text-lg text-ink prose-measure">{reply.message}</p>
      {reply.followUp ? (
        <p className="mt-2 text-ink-soft prose-measure">{reply.followUp}</p>
      ) : null}

      {reply.kind !== 'encourage' ? (
        <button
          type="button"
          onClick={onAskAgain}
          className="mt-4 inline-flex min-h-11 items-center rounded-xl border-2 border-accent bg-surface px-4 py-2 font-semibold text-accent hover:bg-accent-soft"
        >
          {hintsUsed >= 3 ? 'Ask once more' : 'That did not help — say more'}
        </button>
      ) : null}

      <p className="mt-3 text-sm text-ink-muted">
        The coach asks questions rather than giving answers. It is not marking you and it
        does not tell your tutor anything.
      </p>
    </div>
  )
}
