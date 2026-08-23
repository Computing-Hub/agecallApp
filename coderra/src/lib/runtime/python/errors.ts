/**
 * Errors are part of the lesson, so they are modelled properly rather than being
 * whatever the host JavaScript happened to throw. The wording tracks CPython closely
 * enough that a student who moves to a real editor recognises the same messages.
 */
export class PyError extends Error {
  constructor(
    readonly kind: string,
    message: string,
    readonly line: number | null = null,
  ) {
    super(message)
    this.name = kind
  }

  /** Rendered into the output pane, in the shape CPython uses. */
  format(): string {
    const location = this.line ? `  line ${this.line}\n` : ''
    return `${location}${this.kind}: ${this.message}`
  }
}

export const syntaxError = (message: string, line: number | null) =>
  new PyError('SyntaxError', message, line)

export const nameError = (name: string, line: number | null) =>
  new PyError('NameError', `name '${name}' is not defined`, line)

export const typeError = (message: string, line: number | null) =>
  new PyError('TypeError', message, line)

export const valueError = (message: string, line: number | null) =>
  new PyError('ValueError', message, line)

export const zeroDivisionError = (line: number | null) =>
  new PyError('ZeroDivisionError', 'division by zero', line)

export const indexError = (line: number | null) =>
  new PyError('IndexError', 'list index out of range', line)

/**
 * Not a Python error — this is the interpreter protecting the browser tab from a
 * runaway loop. Worth its own type so the message can be encouraging rather than
 * alarming.
 */
export const stepLimitError = (limit: number) =>
  new PyError(
    'TooManySteps',
    `this program did more than ${limit.toLocaleString('en-GB')} steps and was stopped. ` +
      'That usually means a loop never finishes — check the condition on your while loop.',
    null,
  )
