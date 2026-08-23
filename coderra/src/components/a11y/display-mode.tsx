'use client'

import { useEffect, useRef, useState } from 'react'

/**
 * The reader controls how the site looks.
 *
 * Three modes, applied as `data-display` on <html>:
 *   standard        — the default
 *   low-distraction — flat surfaces, no decorative colour or imagery, no movement
 *   larger-text     — everything scales up from the root font size
 *
 * The choice is stored in localStorage and re-applied by an inline script in the
 * document head (see `DisplayModeScript`) so the page never flashes the wrong
 * mode before hydration.
 */

export const DISPLAY_MODES = [
  {
    value: 'standard',
    label: 'Standard',
    description: 'The normal layout.',
  },
  {
    value: 'low-distraction',
    label: 'Low distraction',
    description: 'Plain backgrounds, no decorative images, nothing moves.',
  },
  {
    value: 'larger-text',
    label: 'Larger text',
    description: 'Everything is bigger, including buttons.',
  },
] as const

export type DisplayMode = (typeof DISPLAY_MODES)[number]['value']

const STORAGE_KEY = 'coderra_display_mode'

/**
 * Runs before paint. Kept tiny and dependency-free on purpose; a try/catch is
 * required because Safari private browsing throws on localStorage access.
 */
export function DisplayModeScript() {
  const js = `try{var m=localStorage.getItem('${STORAGE_KEY}');if(m==='low-distraction'||m==='larger-text'){document.documentElement.setAttribute('data-display',m)}}catch(e){}`
  return <script dangerouslySetInnerHTML={{ __html: js }} />
}

export function DisplayModeMenu() {
  const [open, setOpen] = useState(false)
  const [mode, setMode] = useState<DisplayMode>('standard')
  const panelRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY)
      if (stored === 'low-distraction' || stored === 'larger-text') setMode(stored)
    } catch {
      /* storage unavailable — the standard mode is a fine fallback */
    }
  }, [])

  // Escape closes and returns focus to the trigger, as a menu should.
  useEffect(() => {
    if (!open) return
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false)
        buttonRef.current?.focus()
      }
    }
    function onPointerDown(event: MouseEvent) {
      const target = event.target as Node
      if (
        panelRef.current &&
        !panelRef.current.contains(target) &&
        !buttonRef.current?.contains(target)
      ) {
        setOpen(false)
      }
    }
    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('mousedown', onPointerDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('mousedown', onPointerDown)
    }
  }, [open])

  function choose(next: DisplayMode) {
    setMode(next)
    const root = document.documentElement
    if (next === 'standard') root.removeAttribute('data-display')
    else root.setAttribute('data-display', next)
    try {
      localStorage.setItem(STORAGE_KEY, next)
    } catch {
      /* the mode still applies for this visit */
    }
  }

  return (
    <div className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="display-mode-panel"
        className="inline-flex min-h-11 items-center gap-2 rounded-xl border-2 border-line px-4 py-2 text-sm font-semibold text-ink hover:bg-surface-subtle"
      >
        <span aria-hidden="true">Aa</span>
        Display
      </button>

      {open ? (
        <div
          ref={panelRef}
          id="display-mode-panel"
          className="absolute right-0 z-50 mt-2 w-80 rounded-card border-2 border-line bg-surface p-4 shadow-lg"
        >
          <fieldset>
            <legend className="text-sm font-bold uppercase tracking-wide text-ink-muted">
              How should this site look?
            </legend>
            <div className="mt-3 grid gap-2">
              {DISPLAY_MODES.map((option) => (
                <label
                  key={option.value}
                  htmlFor={`display-${option.value}`}
                  className="flex cursor-pointer items-start gap-3 rounded-lg border-2 border-line p-3 hover:bg-surface-subtle has-checked:border-brand has-checked:bg-brand-soft"
                >
                  <input
                    id={`display-${option.value}`}
                    type="radio"
                    name="display-mode"
                    value={option.value}
                    checked={mode === option.value}
                    onChange={() => choose(option.value)}
                    className="mt-1 h-5 w-5 accent-[#0d6b68]"
                  />
                  <span>
                    <span className="block font-semibold text-ink">{option.label}</span>
                    <span className="mt-0.5 block text-sm text-ink-soft">
                      {option.description}
                    </span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <p className="mt-3 text-sm text-ink-muted">
            Your choice is kept on this device only.
          </p>
        </div>
      ) : null}
    </div>
  )
}
