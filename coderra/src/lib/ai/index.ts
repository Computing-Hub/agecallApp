import { heuristicCoach } from './heuristic-coach'
import type { CodeCoach } from './code-coach'

/**
 * Provider selection for the Code Coach.
 *
 * Only the heuristic coach exists in Phase 1 — no paid AI API is called anywhere in
 * the MVP. Adding an LLM provider means adding a module here that implements
 * `CodeCoach` and honours the same escalation ladder; nothing that calls the coach
 * changes. That call would have to happen server-side, so the key never reaches the
 * browser.
 */
export function getCodeCoach(): CodeCoach {
  return heuristicCoach
}

export type { CoachContext, CoachReply, CoachReplyKind, CodeCoach } from './code-coach'
