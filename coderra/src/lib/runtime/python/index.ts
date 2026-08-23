import { interpret } from './interpreter'

/**
 * How student code runs.
 *
 * The one rule this seam exists to protect: untrusted student Python is NEVER
 * executed on the server. Both implementations run in the browser, and the
 * interface is shaped so that swapping one for the other changes no calling code.
 *
 *   localPythonRunner  — built. A small interpreter for the teaching subset,
 *                        instant, offline, with a step budget.
 *   pyodideRunner      — Phase 2. Full CPython on WebAssembly, in a Web Worker so
 *                        it is memory-isolated and can be terminated mid-run.
 *
 * The local interpreter is the default rather than a fallback because a ten-year-old
 * should not wait for a 10MB download before printing "Hello". Pyodide becomes worth
 * its weight later, when lessons need real libraries.
 */

export type RunResult = {
  /** Everything the program printed, one entry per line. */
  output: string[]
  /** Present when the program stopped early. Shown to the student verbatim. */
  error: { kind: string; message: string; line: number | null; display: string } | null
  /** Interpreter steps used — surfaced for the step-budget message, not for grading. */
  steps: number
  durationMs: number
}

export interface PythonRunner {
  readonly id: string
  readonly label: string
  run(source: string, options?: { timeoutMs?: number }): Promise<RunResult>
}

export const localPythonRunner: PythonRunner = {
  id: 'local',
  label: 'Coderra Python (teaching subset)',

  async run(source) {
    const startedAt = performance.now()
    const result = interpret(source)
    return {
      output: result.output,
      error: result.error
        ? {
            kind: result.error.kind,
            message: result.error.message,
            line: result.error.line,
            display: result.error.format(),
          }
        : null,
      steps: result.steps,
      durationMs: Math.round(performance.now() - startedAt),
    }
  },
}

export function getPythonRunner(): PythonRunner {
  return localPythonRunner
}
