/**
 * Code Coach — the interface.
 *
 * The whole point of this feature is what it refuses to do. Asked about a broken
 * condition it must say
 *
 *     "Have a look at the condition on line 6. What value does score need to be
 *      before this message should appear?"
 *
 * and never
 *
 *     "The answer is score >= 10."
 *
 * A student who is handed the answer has learned that asking produces answers. A
 * student who is asked a question has to look at their own code, which is the skill
 * the lesson is actually for.
 *
 * The escalation ladder below is part of the contract, not an implementation detail:
 * any provider added later — including an LLM one — must follow the same order and
 * must not skip a rung because it is confident.
 */

export type CoachContext = {
  /** What the student is trying to do, from the activity. */
  instructions: string
  /** The concepts this activity is teaching. */
  concepts: string[]
  /** The student's current code. */
  source: string
  /** The most recent error, if the program did not run. */
  lastError: { kind: string; message: string; line: number | null } | null
  /** What the program printed on its last run. */
  lastOutput: string[]
  /** What it should print, when the activity has a definite answer. */
  expectedOutput: string | null
  /** How many times they have run it. Drives escalation. */
  attempts: number
  /** How many hints they have already asked for on this activity. */
  hintsUsed: number
}

/**
 * The rungs, loosest help first. A provider must not return a rung more than one
 * step beyond `hintsUsed`.
 */
export type CoachReplyKind =
  | 'orient' // "read the error and tell me which line it names"
  | 'question' // "what value does score need to be here?"
  | 'hint' // "the comparison on line 6 is the part to change"
  | 'explain' // explains the concept, still without editing their code
  | 'encourage' // no problem found; says what is working

export type CoachReply = {
  kind: CoachReplyKind
  message: string
  /** An optional second line the student can act on immediately. */
  followUp?: string
}

export interface CodeCoach {
  readonly id: string
  respond(context: CoachContext): Promise<CoachReply>
}
