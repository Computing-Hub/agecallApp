import type { Expr, Stmt } from './ast'
import {
  PyError,
  indexError,
  nameError,
  stepLimitError,
  syntaxError,
  typeError,
  valueError,
  zeroDivisionError,
} from './errors'
import { parse } from './parser'
import {
  NONE,
  bool,
  float,
  int,
  isNumber,
  list,
  numberOf,
  pyEquals,
  pyRepr,
  pyStr,
  str,
  truthy,
  typeName,
  type PyValue,
} from './values'

/**
 * A tree-walking interpreter for the teaching subset of Python.
 *
 * It runs entirely in the browser. It cannot touch the network, the DOM, the
 * filesystem or anything else — the only effect it can have is appending to the
 * `output` array below. A step budget stops a runaway loop from freezing the tab,
 * which matters when the person writing the loop is eleven.
 */

const DEFAULT_STEP_LIMIT = 400_000
const MAX_OUTPUT_LINES = 500

type Scope = Map<string, PyValue>

class ReturnSignal {
  constructor(readonly value: PyValue) {}
}
class BreakSignal {}
class ContinueSignal {}

export type InterpretResult = {
  output: string[]
  error: PyError | null
  steps: number
}

export function interpret(
  source: string,
  options: { stepLimit?: number } = {},
): InterpretResult {
  const stepLimit = options.stepLimit ?? DEFAULT_STEP_LIMIT
  const output: string[] = []
  let steps = 0
  let truncated = false

  const globals: Scope = new Map()

  function emit(text: string): void {
    if (output.length >= MAX_OUTPUT_LINES) {
      if (!truncated) {
        truncated = true
        output.push(`… output stopped after ${MAX_OUTPUT_LINES} lines.`)
      }
      return
    }
    output.push(text)
  }

  function tick(): void {
    steps += 1
    if (steps > stepLimit) throw stepLimitError(stepLimit)
  }

  // --- builtins ------------------------------------------------------------

  function callBuiltin(name: string, args: PyValue[], line: number): PyValue | undefined {
    switch (name) {
      case 'print': {
        emit(args.map(pyStr).join(' '))
        return NONE
      }
      case 'len': {
        const value = args[0]
        if (!value) throw typeError('len() takes exactly one argument', line)
        if (value.t === 'str') return int(value.v.length)
        if (value.t === 'list') return int(value.v.length)
        throw typeError(`object of type '${typeName(value)}' has no len()`, line)
      }
      case 'str':
        return str(args[0] ? pyStr(args[0]) : '')
      case 'repr':
        return str(args[0] ? pyRepr(args[0]) : '')
      case 'int': {
        const value = args[0] ?? int(0)
        if (value.t === 'str') {
          const parsed = Number(value.v.trim())
          if (!Number.isFinite(parsed)) {
            throw valueError(
              `invalid literal for int() with base 10: '${value.v}'`,
              line,
            )
          }
          return int(parsed)
        }
        if (isNumber(value)) return int(numberOf(value))
        throw typeError(`int() argument cannot be '${typeName(value)}'`, line)
      }
      case 'float': {
        const value = args[0] ?? float(0)
        if (value.t === 'str') {
          const parsed = Number(value.v.trim())
          if (!Number.isFinite(parsed)) {
            throw valueError(`could not convert string to float: '${value.v}'`, line)
          }
          return float(parsed)
        }
        if (isNumber(value)) return float(numberOf(value))
        throw typeError(`float() argument cannot be '${typeName(value)}'`, line)
      }
      case 'bool':
        return bool(args[0] ? truthy(args[0]) : false)
      case 'abs': {
        const value = args[0]
        if (!value || !isNumber(value)) throw typeError('abs() needs a number', line)
        const n = Math.abs(numberOf(value))
        return value.t === 'float' ? float(n) : int(n)
      }
      case 'round': {
        const value = args[0]
        if (!value || !isNumber(value)) throw typeError('round() needs a number', line)
        const digits = args[1] && isNumber(args[1]) ? numberOf(args[1]) : 0
        const factor = 10 ** digits
        const rounded = Math.round(numberOf(value) * factor) / factor
        return digits > 0 ? float(rounded) : int(rounded)
      }
      case 'min':
      case 'max': {
        const values = args.length === 1 && args[0]?.t === 'list' ? args[0].v : args
        if (values.length === 0) throw valueError(`${name}() arg is an empty sequence`, line)
        const numbers = values.map((v) => {
          if (!isNumber(v)) throw typeError(`${name}() needs numbers`, line)
          return numberOf(v)
        })
        const result = name === 'min' ? Math.min(...numbers) : Math.max(...numbers)
        return values.some((v) => v.t === 'float') ? float(result) : int(result)
      }
      case 'sum': {
        const value = args[0]
        if (!value || value.t !== 'list') throw typeError('sum() needs a list', line)
        let total = 0
        let anyFloat = false
        for (const item of value.v) {
          if (!isNumber(item)) throw typeError('sum() needs a list of numbers', line)
          if (item.t === 'float') anyFloat = true
          total += numberOf(item)
        }
        return anyFloat ? float(total) : int(total)
      }
      case 'range': {
        const nums = args.map((a) => {
          if (!isNumber(a)) throw typeError('range() needs whole numbers', line)
          return Math.trunc(numberOf(a))
        })
        const [a = 0, b, c] = nums
        const start = b === undefined ? 0 : a
        const stop = b === undefined ? a : b
        const step = c ?? 1
        if (step === 0) throw valueError('range() arg 3 must not be zero', line)
        const items: PyValue[] = []
        for (let i = start; step > 0 ? i < stop : i > stop; i += step) {
          tick()
          items.push(int(i))
        }
        return list(items)
      }
      case 'input':
        // Better a clear explanation than a mysterious hang.
        throw typeError(
          'input() is not available here — this workspace has no keyboard input. ' +
            'Set the value in a variable instead, like: name = "Alex"',
          line,
        )
      default:
        return undefined
    }
  }

  // --- method calls on strings and lists -----------------------------------

  function callMethod(
    target: PyValue,
    method: string,
    args: PyValue[],
    line: number,
  ): PyValue {
    if (target.t === 'str') {
      switch (method) {
        case 'upper':
          return str(target.v.toUpperCase())
        case 'lower':
          return str(target.v.toLowerCase())
        case 'strip':
          return str(target.v.trim())
        case 'title':
          return str(target.v.replace(/\w\S*/g, (w) => w[0]!.toUpperCase() + w.slice(1).toLowerCase()))
        case 'startswith':
          return bool(args[0]?.t === 'str' ? target.v.startsWith(args[0].v) : false)
        case 'endswith':
          return bool(args[0]?.t === 'str' ? target.v.endsWith(args[0].v) : false)
        case 'replace': {
          const from = args[0]
          const to = args[1]
          if (from?.t !== 'str' || to?.t !== 'str') {
            throw typeError('replace() needs two strings', line)
          }
          return str(target.v.split(from.v).join(to.v))
        }
        case 'split': {
          const sep = args[0]?.t === 'str' ? args[0].v : ' '
          return list(target.v.split(sep).map(str))
        }
      }
    }

    if (target.t === 'list') {
      switch (method) {
        case 'append':
          if (args[0]) target.v.push(args[0])
          return NONE
        case 'pop': {
          const popped = target.v.pop()
          if (!popped) throw indexError(line)
          return popped
        }
        case 'count':
          return int(args[0] ? target.v.filter((i) => pyEquals(i, args[0]!)).length : 0)
      }
    }

    throw typeError(`'${typeName(target)}' object has no method '${method}'`, line)
  }

  // --- expressions ---------------------------------------------------------

  function evaluate(node: Expr, scope: Scope): PyValue {
    tick()

    switch (node.kind) {
      case 'num':
        return node.isFloat ? float(node.value) : int(node.value)
      case 'str':
        return str(node.value)
      case 'fstr':
        return str(interpolate(node.value, scope, node.line))
      case 'bool':
        return bool(node.value)
      case 'none':
        return NONE
      case 'list':
        return list(node.items.map((item) => evaluate(item, scope)))

      case 'name': {
        const local = scope.get(node.name)
        if (local !== undefined) return local
        const global = globals.get(node.name)
        if (global !== undefined) return global
        throw nameError(node.name, node.line)
      }

      case 'unary': {
        const value = evaluate(node.operand, scope)
        if (node.op === 'not') return bool(!truthy(value))
        if (!isNumber(value)) {
          throw typeError(`bad operand type for unary -: '${typeName(value)}'`, node.line)
        }
        return value.t === 'float' ? float(-numberOf(value)) : int(-numberOf(value))
      }

      case 'logical': {
        // Short-circuiting, and Python returns the operand rather than a bool.
        const left = evaluate(node.left, scope)
        if (node.op === 'and') return truthy(left) ? evaluate(node.right, scope) : left
        return truthy(left) ? left : evaluate(node.right, scope)
      }

      case 'binary':
        return binaryOp(node.op, evaluate(node.left, scope), evaluate(node.right, scope), node.line)

      case 'compare':
        return compareOp(node.op, evaluate(node.left, scope), evaluate(node.right, scope), node.line)

      case 'index': {
        const target = evaluate(node.target, scope)
        const index = evaluate(node.index, scope)
        if (!isNumber(index)) {
          throw typeError(
            `list indices must be integers, not '${typeName(index)}'`,
            node.line,
          )
        }
        const raw = Math.trunc(numberOf(index))
        if (target.t === 'list') {
          const at = raw < 0 ? target.v.length + raw : raw
          const item = target.v[at]
          if (item === undefined) throw indexError(node.line)
          return item
        }
        if (target.t === 'str') {
          const at = raw < 0 ? target.v.length + raw : raw
          const char = target.v[at]
          if (char === undefined) {
            throw new PyError('IndexError', 'string index out of range', node.line)
          }
          return str(char)
        }
        throw typeError(`'${typeName(target)}' object is not subscriptable`, node.line)
      }

      case 'attr':
        // Attributes only exist as the target of a method call in this subset.
        throw typeError(
          `'${typeName(evaluate(node.target, scope))}' object has no attribute '${node.name}'`,
          node.line,
        )

      case 'call': {
        if (node.callee.kind === 'attr') {
          const target = evaluate(node.callee.target, scope)
          const args = node.args.map((arg) => evaluate(arg, scope))
          return callMethod(target, node.callee.name, args, node.line)
        }

        if (node.callee.kind !== 'name') {
          throw typeError('this is not something you can call', node.line)
        }

        const name = node.callee.name
        const args = node.args.map((arg) => evaluate(arg, scope))

        // A user-defined function of the same name wins, as in Python.
        const defined = scope.get(name) ?? globals.get(name)
        if (defined && defined.t === 'func') return callFunction(defined, args, node.line)

        const builtin = callBuiltin(name, args, node.line)
        if (builtin !== undefined) return builtin

        if (defined) throw typeError(`'${typeName(defined)}' object is not callable`, node.line)
        throw nameError(name, node.line)
      }
    }
  }

  function callFunction(
    fn: Extract<PyValue, { t: 'func' }>,
    args: PyValue[],
    line: number,
  ): PyValue {
    if (args.length !== fn.params.length) {
      throw typeError(
        `${fn.name}() takes ${fn.params.length} argument${fn.params.length === 1 ? '' : 's'} but ${args.length} ${args.length === 1 ? 'was' : 'were'} given`,
        line,
      )
    }
    const scope: Scope = new Map()
    fn.params.forEach((param, index) => scope.set(param, args[index] ?? NONE))

    try {
      execBlock(fn.body as Stmt[], scope)
    } catch (error) {
      if (error instanceof ReturnSignal) return error.value
      throw error
    }
    return NONE
  }

  /** f-strings: only `{name}` and `{expression}` — no format specs in this subset. */
  function interpolate(template: string, scope: Scope, line: number): string {
    let out = ''
    let index = 0
    while (index < template.length) {
      const char = template[index]!
      if (char === '{') {
        const end = template.indexOf('}', index)
        if (end === -1) throw syntaxError("f-string: expecting '}'", line)
        const inner = template.slice(index + 1, end).trim()
        if (inner.length === 0) throw syntaxError('f-string: empty expression', line)
        const parsed = parse(`${inner}\n`)
        const first = parsed[0]
        if (!first || first.kind !== 'expr') {
          throw syntaxError('f-string: that is not an expression', line)
        }
        out += pyStr(evaluate(first.expr, scope))
        index = end + 1
        continue
      }
      out += char
      index += 1
    }
    return out
  }

  function binaryOp(op: string, left: PyValue, right: PyValue, line: number): PyValue {
    if (op === '+') {
      if (left.t === 'str' && right.t === 'str') return str(left.v + right.v)
      if (left.t === 'list' && right.t === 'list') return list([...left.v, ...right.v])
      if (left.t === 'str' || right.t === 'str') {
        // The classic beginner error, answered with the actual fix.
        throw typeError(
          `can only concatenate str to str, not '${typeName(left.t === 'str' ? right : left)}' — ` +
            'try str() around the number, or use a comma in print()',
          line,
        )
      }
    }

    if (op === '*') {
      if (left.t === 'str' && isNumber(right)) return str(left.v.repeat(Math.max(0, Math.trunc(numberOf(right)))))
      if (isNumber(left) && right.t === 'str') return str(right.v.repeat(Math.max(0, Math.trunc(numberOf(left)))))
    }

    if (!isNumber(left) || !isNumber(right)) {
      throw typeError(
        `unsupported operand type(s) for ${op}: '${typeName(left)}' and '${typeName(right)}'`,
        line,
      )
    }

    const a = numberOf(left)
    const b = numberOf(right)
    const bothInt = left.t !== 'float' && right.t !== 'float'

    switch (op) {
      case '+':
        return bothInt ? int(a + b) : float(a + b)
      case '-':
        return bothInt ? int(a - b) : float(a - b)
      case '*':
        return bothInt ? int(a * b) : float(a * b)
      case '/':
        // Python 3: `/` is always float division, even for two ints.
        if (b === 0) throw zeroDivisionError(line)
        return float(a / b)
      case '//':
        if (b === 0) throw zeroDivisionError(line)
        return bothInt ? int(Math.floor(a / b)) : float(Math.floor(a / b))
      case '%':
        if (b === 0) throw zeroDivisionError(line)
        // Python's modulo takes the sign of the divisor, unlike JavaScript's.
        return bothInt ? int(((a % b) + b) % b) : float(((a % b) + b) % b)
      case '**': {
        const result = a ** b
        return bothInt && b >= 0 ? int(result) : float(result)
      }
      default:
        throw typeError(`unknown operator ${op}`, line)
    }
  }

  function compareOp(op: string, left: PyValue, right: PyValue, line: number): PyValue {
    if (op === '==') return bool(pyEquals(left, right))
    if (op === '!=') return bool(!pyEquals(left, right))

    if (op === 'in') {
      if (right.t === 'list') return bool(right.v.some((item) => pyEquals(item, left)))
      if (right.t === 'str' && left.t === 'str') return bool(right.v.includes(left.v))
      throw typeError(`argument of type '${typeName(right)}' is not iterable`, line)
    }

    if (left.t === 'str' && right.t === 'str') {
      switch (op) {
        case '<':
          return bool(left.v < right.v)
        case '<=':
          return bool(left.v <= right.v)
        case '>':
          return bool(left.v > right.v)
        case '>=':
          return bool(left.v >= right.v)
      }
    }

    if (!isNumber(left) || !isNumber(right)) {
      throw typeError(
        `'${op}' not supported between instances of '${typeName(left)}' and '${typeName(right)}'`,
        line,
      )
    }

    const a = numberOf(left)
    const b = numberOf(right)
    switch (op) {
      case '<':
        return bool(a < b)
      case '<=':
        return bool(a <= b)
      case '>':
        return bool(a > b)
      case '>=':
        return bool(a >= b)
      default:
        throw typeError(`unknown comparison ${op}`, line)
    }
  }

  // --- statements ----------------------------------------------------------

  function assign(scope: Scope, name: string, value: PyValue): void {
    // No `global` keyword in this subset: a name assigned inside a function is
    // local, which is exactly Python's rule and the source of a classic confusion.
    if (scope === globals) globals.set(name, value)
    else scope.set(name, value)
  }

  function execBlock(body: Stmt[], scope: Scope): void {
    for (const statement of body) exec(statement, scope)
  }

  function exec(node: Stmt, scope: Scope): void {
    tick()

    switch (node.kind) {
      case 'expr':
        evaluate(node.expr, scope)
        return

      case 'assign':
        assign(scope, node.target, evaluate(node.value, scope))
        return

      case 'augassign': {
        const existing = scope.get(node.target) ?? globals.get(node.target)
        if (existing === undefined) throw nameError(node.target, node.line)
        assign(
          scope,
          node.target,
          binaryOp(node.op, existing, evaluate(node.value, scope), node.line),
        )
        return
      }

      case 'indexAssign': {
        const target = evaluate(node.target, scope)
        const index = evaluate(node.index, scope)
        if (target.t !== 'list') {
          throw typeError(
            `'${typeName(target)}' object does not support item assignment`,
            node.line,
          )
        }
        if (!isNumber(index)) throw typeError('list indices must be integers', node.line)
        const raw = Math.trunc(numberOf(index))
        const at = raw < 0 ? target.v.length + raw : raw
        if (at < 0 || at >= target.v.length) throw indexError(node.line)
        target.v[at] = evaluate(node.value, scope)
        return
      }

      case 'if': {
        for (const branch of node.branches) {
          if (truthy(evaluate(branch.test, scope))) {
            execBlock(branch.body, scope)
            return
          }
        }
        if (node.orelse) execBlock(node.orelse, scope)
        return
      }

      case 'while': {
        while (truthy(evaluate(node.test, scope))) {
          tick()
          try {
            execBlock(node.body, scope)
          } catch (error) {
            if (error instanceof BreakSignal) break
            if (error instanceof ContinueSignal) continue
            throw error
          }
        }
        return
      }

      case 'for': {
        const iterable = evaluate(node.iterable, scope)
        const items =
          iterable.t === 'list'
            ? iterable.v
            : iterable.t === 'str'
              ? [...iterable.v].map(str)
              : null
        if (!items) {
          throw typeError(`'${typeName(iterable)}' object is not iterable`, node.line)
        }
        for (const item of items) {
          tick()
          assign(scope, node.target, item)
          try {
            execBlock(node.body, scope)
          } catch (error) {
            if (error instanceof BreakSignal) break
            if (error instanceof ContinueSignal) continue
            throw error
          }
        }
        return
      }

      case 'def':
        assign(scope, node.name, {
          t: 'func',
          name: node.name,
          params: node.params,
          body: node.body,
        })
        return

      case 'return':
        throw new ReturnSignal(node.value ? evaluate(node.value, scope) : NONE)

      case 'break':
        throw new BreakSignal()

      case 'continue':
        throw new ContinueSignal()

      case 'pass':
        return
    }
  }

  // --- run -----------------------------------------------------------------

  try {
    const program = parse(source)
    execBlock(program, globals)
    return { output, error: null, steps }
  } catch (error) {
    if (error instanceof PyError) return { output, error, steps }
    if (error instanceof ReturnSignal) {
      return {
        output,
        error: syntaxError("'return' outside function", null),
        steps,
      }
    }
    if (error instanceof BreakSignal || error instanceof ContinueSignal) {
      return {
        output,
        error: syntaxError("'break' or 'continue' outside a loop", null),
        steps,
      }
    }
    if (error instanceof RangeError) {
      return {
        output,
        error: new PyError(
          'RecursionError',
          'this program called itself too many times — check that your function has a way to stop',
          null,
        ),
        steps,
      }
    }
    throw error
  }
}
