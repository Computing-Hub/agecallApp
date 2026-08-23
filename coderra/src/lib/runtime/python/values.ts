/**
 * Python values, tagged.
 *
 * Int and float are separate tags rather than both being a JavaScript number,
 * because the difference is visible to a learner: `6 / 2` prints `3.0` and
 * `6 // 2` prints `3`. Getting that wrong would teach the wrong thing, and a
 * student who then met real CPython would be confused by their own lesson.
 */
export type PyValue =
  | { t: 'int'; v: number }
  | { t: 'float'; v: number }
  | { t: 'str'; v: string }
  | { t: 'bool'; v: boolean }
  | { t: 'none' }
  | { t: 'list'; v: PyValue[] }
  | { t: 'func'; name: string; params: string[]; body: unknown[] }

export const NONE: PyValue = { t: 'none' }

export const int = (v: number): PyValue => ({ t: 'int', v: Math.trunc(v) })
export const float = (v: number): PyValue => ({ t: 'float', v })
export const str = (v: string): PyValue => ({ t: 'str', v })
export const bool = (v: boolean): PyValue => ({ t: 'bool', v })
export const list = (v: PyValue[]): PyValue => ({ t: 'list', v })

/** The name CPython would use in an error message. */
export function typeName(value: PyValue): string {
  switch (value.t) {
    case 'none':
      return 'NoneType'
    case 'func':
      return 'function'
    default:
      return value.t
  }
}

export function isNumber(value: PyValue): value is
  | { t: 'int'; v: number }
  | { t: 'float'; v: number }
  | { t: 'bool'; v: boolean } {
  return value.t === 'int' || value.t === 'float' || value.t === 'bool'
}

/** Numeric value of an int, float or bool — Python treats True as 1. */
export function numberOf(value: PyValue): number {
  if (value.t === 'bool') return value.v ? 1 : 0
  if (value.t === 'int' || value.t === 'float') return value.v
  return Number.NaN
}

/** Python's truthiness: 0, 0.0, "", [] and None are all falsy. */
export function truthy(value: PyValue): boolean {
  switch (value.t) {
    case 'bool':
      return value.v
    case 'int':
    case 'float':
      return value.v !== 0
    case 'str':
      return value.v.length > 0
    case 'list':
      return value.v.length > 0
    case 'none':
      return false
    case 'func':
      return true
  }
}

/** How a float renders in Python: 3.0, not 3. */
function formatFloat(n: number): string {
  if (!Number.isFinite(n)) return n > 0 ? 'inf' : Number.isNaN(n) ? 'nan' : '-inf'
  if (Number.isInteger(n) && Math.abs(n) < 1e16) return `${n}.0`
  return String(n)
}

/** `str(x)` — what print shows. */
export function pyStr(value: PyValue): string {
  switch (value.t) {
    case 'str':
      return value.v
    case 'int':
      return String(value.v)
    case 'float':
      return formatFloat(value.v)
    case 'bool':
      return value.v ? 'True' : 'False'
    case 'none':
      return 'None'
    case 'list':
      return `[${value.v.map(pyRepr).join(', ')}]`
    case 'func':
      return `<function ${value.name}>`
  }
}

/** `repr(x)` — how a value looks inside a list, with quotes on strings. */
export function pyRepr(value: PyValue): string {
  if (value.t === 'str') return `'${value.v.replace(/'/g, "\\'")}'`
  return pyStr(value)
}

export function pyEquals(a: PyValue, b: PyValue): boolean {
  if (isNumber(a) && isNumber(b)) return numberOf(a) === numberOf(b)
  if (a.t === 'str' && b.t === 'str') return a.v === b.v
  if (a.t === 'none' && b.t === 'none') return true
  if (a.t === 'list' && b.t === 'list') {
    return a.v.length === b.v.length && a.v.every((item, i) => pyEquals(item, b.v[i]!))
  }
  return false
}
