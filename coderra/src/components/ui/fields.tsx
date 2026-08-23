import type { ReactNode } from 'react'
import { FieldError } from './index'

/**
 * Form fields. Every control here has a real <label> bound by `htmlFor`, an
 * optional plain-language hint wired through `aria-describedby`, and an error
 * message that is announced rather than merely coloured.
 */

function labelClasses() {
  return 'block text-base font-semibold text-ink'
}

function controlClasses(hasError: boolean) {
  return [
    'mt-2 block w-full rounded-xl border-2 bg-surface px-4 py-3 text-base text-ink',
    'placeholder:text-ink-muted/70',
    hasError ? 'border-[#8f2a12]' : 'border-line-strong',
  ].join(' ')
}

type BaseProps = {
  name: string
  label: string
  hint?: string
  error?: string
  required?: boolean
  defaultValue?: string
}

function Wrapper({
  name,
  label,
  hint,
  error,
  required,
  children,
}: BaseProps & { children: ReactNode }) {
  return (
    <div>
      <label htmlFor={name} className={labelClasses()}>
        {label}
        {required ? (
          <span className="text-[#8f2a12]" aria-hidden="true">
            {' '}
            *
          </span>
        ) : (
          <span className="ml-2 text-sm font-normal text-ink-muted">(optional)</span>
        )}
      </label>
      {hint ? (
        <p id={`${name}-hint`} className="mt-1 text-sm text-ink-muted prose-measure">
          {hint}
        </p>
      ) : null}
      {children}
      <FieldError id={`${name}-error`} message={error} />
    </div>
  )
}

function describedBy({ name, hint, error }: BaseProps) {
  const ids = [hint ? `${name}-hint` : null, error ? `${name}-error` : null].filter(
    Boolean,
  )
  return ids.length ? ids.join(' ') : undefined
}

export function TextField(
  props: BaseProps & { type?: 'text' | 'email' | 'tel' | 'number' | 'password'; placeholder?: string },
) {
  const { type = 'text', placeholder, ...base } = props
  return (
    <Wrapper {...base}>
      <input
        id={base.name}
        name={base.name}
        type={type}
        placeholder={placeholder}
        required={base.required}
        defaultValue={base.defaultValue}
        aria-describedby={describedBy(base)}
        aria-invalid={base.error ? true : undefined}
        className={controlClasses(Boolean(base.error))}
      />
    </Wrapper>
  )
}

export function TextArea(props: BaseProps & { rows?: number; placeholder?: string }) {
  const { rows = 4, placeholder, ...base } = props
  return (
    <Wrapper {...base}>
      <textarea
        id={base.name}
        name={base.name}
        rows={rows}
        placeholder={placeholder}
        required={base.required}
        defaultValue={base.defaultValue}
        aria-describedby={describedBy(base)}
        aria-invalid={base.error ? true : undefined}
        className={controlClasses(Boolean(base.error))}
      />
    </Wrapper>
  )
}

export function SelectField(
  props: BaseProps & { options: ReadonlyArray<{ value: string; label: string }> },
) {
  const { options, ...base } = props
  return (
    <Wrapper {...base}>
      <select
        id={base.name}
        name={base.name}
        required={base.required}
        defaultValue={base.defaultValue}
        aria-describedby={describedBy(base)}
        aria-invalid={base.error ? true : undefined}
        className={controlClasses(Boolean(base.error))}
      >
        <option value="">Choose…</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </Wrapper>
  )
}

/**
 * A radio group in a <fieldset>, which is what a screen reader needs in order to
 * announce the question along with each choice.
 */
export function RadioGroup({
  name,
  legend,
  hint,
  error,
  options,
  defaultValue,
}: {
  name: string
  legend: string
  hint?: string
  error?: string
  options: ReadonlyArray<{ value: string; label: string; description?: string }>
  defaultValue?: string
}) {
  return (
    <fieldset>
      <legend className="text-base font-semibold text-ink">{legend}</legend>
      {hint ? (
        <p className="mt-1 text-sm text-ink-muted prose-measure">{hint}</p>
      ) : null}
      <div className="mt-3 grid gap-3">
        {options.map((o) => (
          <label
            key={o.value}
            htmlFor={`${name}-${o.value}`}
            className="flex cursor-pointer items-start gap-3 rounded-xl border-2 border-line bg-surface p-4 hover:bg-surface-subtle has-checked:border-brand has-checked:bg-brand-soft"
          >
            <input
              id={`${name}-${o.value}`}
              type="radio"
              name={name}
              value={o.value}
              defaultChecked={defaultValue === o.value}
              className="mt-1 h-5 w-5 accent-[#0d6b68]"
            />
            <span>
              <span className="block font-semibold text-ink">{o.label}</span>
              {o.description ? (
                <span className="mt-0.5 block text-sm text-ink-soft">{o.description}</span>
              ) : null}
            </span>
          </label>
        ))}
      </div>
      <FieldError id={`${name}-error`} message={error} />
    </fieldset>
  )
}

export function CheckboxField({
  name,
  label,
  hint,
  error,
  required,
}: BaseProps) {
  return (
    <div>
      <label
        htmlFor={name}
        className="flex cursor-pointer items-start gap-3 rounded-xl border-2 border-line bg-surface p-4 has-checked:border-brand has-checked:bg-brand-soft"
      >
        <input
          id={name}
          name={name}
          type="checkbox"
          value="yes"
          required={required}
          aria-describedby={hint ? `${name}-hint` : undefined}
          className="mt-1 h-5 w-5 accent-[#0d6b68]"
        />
        <span>
          <span className="block font-semibold text-ink">{label}</span>
          {hint ? (
            <span id={`${name}-hint`} className="mt-0.5 block text-sm text-ink-soft">
              {hint}
            </span>
          ) : null}
        </span>
      </label>
      <FieldError id={`${name}-error`} message={error} />
    </div>
  )
}
