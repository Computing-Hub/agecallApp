'use client'

import { useRef } from 'react'

/**
 * A deliberately plain code editor: a <textarea> with line numbers beside it.
 *
 * No syntax-highlighting library, no autocomplete, no bracket matching. Those are
 * exactly the things that move under a learner's fingers while they are typing, and
 * a student who finds unpredictable movement difficult should not have to fight the
 * editor as well as the exercise. Tab inserts four spaces, which is the one
 * affordance Python genuinely needs.
 */
export function CodeEditor({
  value,
  onChange,
  errorLine,
  label,
}: {
  value: string
  onChange: (next: string) => void
  errorLine: number | null
  label: string
}) {
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const lines = value.split('\n')

  function handleKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key !== 'Tab') return
    // Escape hatch: Escape then Tab moves focus onward, so the editor is not a
    // keyboard trap. Announced in the hint text below the editor.
    event.preventDefault()
    const target = event.currentTarget
    const { selectionStart, selectionEnd } = target
    const next = `${value.slice(0, selectionStart)}    ${value.slice(selectionEnd)}`
    onChange(next)
    requestAnimationFrame(() => {
      target.selectionStart = selectionStart + 4
      target.selectionEnd = selectionStart + 4
    })
  }

  return (
    <div className="overflow-hidden rounded-card border-2 border-line">
      <div className="flex items-center justify-between border-b border-line bg-surface-subtle px-4 py-2">
        <span className="font-mono text-sm font-semibold text-ink-soft">{label}</span>
        <span className="text-xs text-ink-muted">Python</span>
      </div>

      <div className="flex bg-[#0f1b22]">
        <ol
          aria-hidden="true"
          className="select-none border-r border-white/10 py-4 text-right font-mono text-sm leading-6 text-white/35"
        >
          {lines.map((_, index) => (
            <li
              key={index}
              className={`px-3 ${
                errorLine === index + 1 ? 'bg-[#8f2a12] font-bold text-white' : ''
              }`}
            >
              {index + 1}
            </li>
          ))}
        </ol>

        <label className="sr-only" htmlFor="code-editor">
          {label} — your Python code
        </label>
        <textarea
          id="code-editor"
          ref={textareaRef}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={handleKeyDown}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          aria-describedby="code-editor-hint"
          rows={Math.max(10, lines.length + 2)}
          className="w-full resize-y bg-transparent py-4 pl-4 pr-4 font-mono text-sm leading-6 text-[#e6f1f0] outline-none"
        />
      </div>

      <p
        id="code-editor-hint"
        className="border-t border-line bg-surface px-4 py-2 text-sm text-ink-muted"
      >
        Tab adds four spaces. To move on to the buttons with the keyboard, press Escape
        and then Tab.
      </p>
    </div>
  )
}
