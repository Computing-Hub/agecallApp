'use client'

import type { RunResult } from '@/lib/runtime/python'

/**
 * The output pane.
 *
 * An error is presented as information — "Python stopped, here is where" — rather
 * than as a failure state with a red cross. That framing is the entire point of the
 * Debug step, and a student who has been told errors are useful should not then meet
 * an interface that treats them as punishment.
 */
export function OutputPane({
  result,
  running,
}: {
  result: RunResult | null
  running: boolean
}) {
  return (
    <section
      aria-labelledby="output-heading"
      className="overflow-hidden rounded-card border-2 border-line"
    >
      <h3
        id="output-heading"
        className="border-b border-line bg-surface-subtle px-4 py-2 font-semibold text-ink-soft"
      >
        What your program did
      </h3>

      {/* Announced politely so a screen-reader user hears the result of pressing Run. */}
      <div aria-live="polite" className="bg-[#0f1b22] p-4">
        {running ? (
          <p className="font-mono text-sm text-white/60">Running…</p>
        ) : !result ? (
          <p className="font-mono text-sm text-white/60">
            Press Run to see what happens.
          </p>
        ) : (
          <>
            {result.output.length > 0 ? (
              <pre className="overflow-x-auto font-mono text-sm leading-relaxed text-[#e6f1f0]">
                <code>{result.output.join('\n')}</code>
              </pre>
            ) : result.error ? null : (
              <p className="font-mono text-sm text-white/60">
                It ran, but nothing was printed. Anything you want to see needs to go
                inside print().
              </p>
            )}

            {result.error ? (
              <div className="mt-3 rounded-lg border-l-4 border-[#e8a33d] bg-[#2a1f14] p-3">
                <p className="font-semibold text-[#f5c877]">
                  Python stopped
                  {result.error.line ? ` on line ${result.error.line}` : ''}.
                </p>
                <pre className="mt-1.5 overflow-x-auto font-mono text-sm text-[#f3ddb8]">
                  <code>
                    {result.error.kind}: {result.error.message}
                  </code>
                </pre>
                <p className="mt-2 text-sm text-[#d8c6a8]">
                  This is normal and it is useful. Read which line it names, then look at
                  that line.
                </p>
              </div>
            ) : null}
          </>
        )}
      </div>
    </section>
  )
}
