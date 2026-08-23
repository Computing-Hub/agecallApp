'use client'

import Link from 'next/link'
import { useEffect } from 'react'

/**
 * The last line of defence. It never shows the error text: the person looking at it
 * may be a nine-year-old mid-lesson, and a stack trace helps them not at all while
 * potentially exposing internals. The detail goes to the console for a developer.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error('Unhandled error', error)
  }, [error])

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-surface-subtle px-5 py-16">
      <div className="w-full max-w-xl text-center">
        <h1 className="text-3xl font-bold tracking-tight text-ink sm:text-4xl">
          Something went wrong at our end
        </h1>
        <p className="mt-4 text-lg text-ink-soft">
          This is not something you did. Try again — anything you had saved is still there.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={reset}
            className="inline-flex min-h-14 items-center rounded-xl border-2 border-transparent bg-brand px-7 py-3.5 text-lg font-semibold text-white hover:bg-brand-strong"
          >
            Try again
          </button>
          <Link
            href="/"
            className="inline-flex min-h-14 items-center rounded-xl border-2 border-brand bg-surface px-7 py-3.5 text-lg font-semibold text-brand-strong hover:bg-brand-soft"
          >
            Go to the home page
          </Link>
        </div>
        {error.digest ? (
          <p className="mt-6 font-mono text-sm text-ink-muted">
            If you report this, quote: {error.digest}
          </p>
        ) : null}
      </div>
    </div>
  )
}
