import type { Expr, Stmt } from './ast'
import { syntaxError } from './errors'
import { tokenise, type Token } from './lexer'

/**
 * Recursive-descent parser.
 *
 * Precedence, loosest to tightest: or, and, not, comparison, +/-, * / // %, unary -,
 * ** , call/index/attribute, atom. That is Python's own ordering for this subset.
 */
export function parse(source: string): Stmt[] {
  const tokens = tokenise(source)
  let position = 0

  const peek = (offset = 0): Token => tokens[position + offset] ?? tokens[tokens.length - 1]!
  const current = (): Token => peek(0)

  function advance(): Token {
    const token = current()
    if (token.type !== 'EOF') position += 1
    return token
  }

  function check(type: Token['type'], value?: string): boolean {
    const token = current()
    return token.type === type && (value === undefined || token.value === value)
  }

  function match(type: Token['type'], value?: string): boolean {
    if (!check(type, value)) return false
    advance()
    return true
  }

  function expect(type: Token['type'], value?: string): Token {
    if (!check(type, value)) {
      const token = current()
      const found =
        token.type === 'NEWLINE'
          ? 'end of line'
          : token.type === 'EOF'
            ? 'end of file'
            : `'${token.value}'`
      throw syntaxError(`expected ${value ? `'${value}'` : type.toLowerCase()}, found ${found}`, token.line)
    }
    return advance()
  }

  function skipNewlines(): void {
    while (check('NEWLINE')) advance()
  }

  // --- statements ----------------------------------------------------------

  function parseBlock(): Stmt[] {
    expect('OP', ':')
    expect('NEWLINE')
    if (!check('INDENT')) {
      throw syntaxError('expected an indented block after this line', current().line)
    }
    advance()

    const body: Stmt[] = []
    while (!check('DEDENT') && !check('EOF')) {
      skipNewlines()
      if (check('DEDENT') || check('EOF')) break
      body.push(parseStatement())
    }
    match('DEDENT')
    if (body.length === 0) {
      throw syntaxError('this block is empty', current().line)
    }
    return body
  }

  function parseStatement(): Stmt {
    const token = current()
    const line = token.line

    if (token.type === 'KEYWORD') {
      switch (token.value) {
        case 'if':
          return parseIf()
        case 'while': {
          advance()
          const test = parseExpression()
          const body = parseBlock()
          return { kind: 'while', test, body, line }
        }
        case 'for': {
          advance()
          const target = expect('NAME').value
          expect('KEYWORD', 'in')
          const iterable = parseExpression()
          const body = parseBlock()
          return { kind: 'for', target, iterable, body, line }
        }
        case 'def': {
          advance()
          const name = expect('NAME').value
          expect('OP', '(')
          const params: string[] = []
          if (!check('OP', ')')) {
            do {
              params.push(expect('NAME').value)
            } while (match('OP', ','))
          }
          expect('OP', ')')
          const body = parseBlock()
          return { kind: 'def', name, params, body, line }
        }
        case 'return': {
          advance()
          const value = check('NEWLINE') ? null : parseExpression()
          expect('NEWLINE')
          return { kind: 'return', value, line }
        }
        case 'break':
          advance()
          expect('NEWLINE')
          return { kind: 'break', line }
        case 'continue':
          advance()
          expect('NEWLINE')
          return { kind: 'continue', line }
        case 'pass':
          advance()
          expect('NEWLINE')
          return { kind: 'pass', line }
        case 'elif':
        case 'else':
          throw syntaxError(
            `'${token.value}' here does not match any 'if' — check the indentation`,
            line,
          )
      }
    }

    // Assignment or a bare expression.
    const expr = parseExpression()

    if (check('OP', '=')) {
      advance()
      const value = parseExpression()
      expect('NEWLINE')
      if (expr.kind === 'name') return { kind: 'assign', target: expr.name, value, line }
      if (expr.kind === 'index') {
        return { kind: 'indexAssign', target: expr.target, index: expr.index, value, line }
      }
      throw syntaxError('cannot assign to this', line)
    }

    for (const op of ['+=', '-=', '*=', '/=', '//=', '**=']) {
      if (check('OP', op)) {
        advance()
        const value = parseExpression()
        expect('NEWLINE')
        if (expr.kind !== 'name') throw syntaxError('cannot assign to this', line)
        return { kind: 'augassign', target: expr.name, op: op.slice(0, -1), value, line }
      }
    }

    expect('NEWLINE')
    return { kind: 'expr', expr, line }
  }

  function parseIf(): Stmt {
    const line = current().line
    expect('KEYWORD', 'if')
    const branches: { test: Expr; body: Stmt[] }[] = []
    branches.push({ test: parseExpression(), body: parseBlock() })

    let orelse: Stmt[] | null = null
    for (;;) {
      skipNewlines()
      if (check('KEYWORD', 'elif')) {
        advance()
        branches.push({ test: parseExpression(), body: parseBlock() })
        continue
      }
      if (check('KEYWORD', 'else')) {
        advance()
        orelse = parseBlock()
      }
      break
    }
    return { kind: 'if', branches, orelse, line }
  }

  // --- expressions ---------------------------------------------------------

  function parseExpression(): Expr {
    return parseOr()
  }

  function parseOr(): Expr {
    let left = parseAnd()
    while (check('KEYWORD', 'or')) {
      const line = advance().line
      left = { kind: 'logical', op: 'or', left, right: parseAnd(), line }
    }
    return left
  }

  function parseAnd(): Expr {
    let left = parseNot()
    while (check('KEYWORD', 'and')) {
      const line = advance().line
      left = { kind: 'logical', op: 'and', left, right: parseNot(), line }
    }
    return left
  }

  function parseNot(): Expr {
    if (check('KEYWORD', 'not')) {
      const line = advance().line
      return { kind: 'unary', op: 'not', operand: parseNot(), line }
    }
    return parseComparison()
  }

  function parseComparison(): Expr {
    let left = parseSum()
    for (;;) {
      const token = current()
      const isCompareOp =
        token.type === 'OP' && ['==', '!=', '<', '<=', '>', '>='].includes(token.value)
      const isIn = token.type === 'KEYWORD' && token.value === 'in'
      if (!isCompareOp && !isIn) break
      advance()
      left = {
        kind: 'compare',
        op: isIn ? 'in' : token.value,
        left,
        right: parseSum(),
        line: token.line,
      }
    }
    return left
  }

  function parseSum(): Expr {
    let left = parseProduct()
    while (check('OP', '+') || check('OP', '-')) {
      const token = advance()
      left = { kind: 'binary', op: token.value, left, right: parseProduct(), line: token.line }
    }
    return left
  }

  function parseProduct(): Expr {
    let left = parseUnary()
    while (check('OP', '*') || check('OP', '/') || check('OP', '//') || check('OP', '%')) {
      const token = advance()
      left = { kind: 'binary', op: token.value, left, right: parseUnary(), line: token.line }
    }
    return left
  }

  function parseUnary(): Expr {
    if (check('OP', '-')) {
      const line = advance().line
      return { kind: 'unary', op: '-', operand: parseUnary(), line }
    }
    return parsePower()
  }

  function parsePower(): Expr {
    const base = parsePostfix()
    if (check('OP', '**')) {
      const token = advance()
      // Right-associative, as in Python: 2 ** 3 ** 2 is 2 ** 9.
      return { kind: 'binary', op: '**', left: base, right: parseUnary(), line: token.line }
    }
    return base
  }

  function parsePostfix(): Expr {
    let expr = parseAtom()
    for (;;) {
      if (check('OP', '(')) {
        const line = advance().line
        const args: Expr[] = []
        if (!check('OP', ')')) {
          do {
            args.push(parseExpression())
          } while (match('OP', ','))
        }
        expect('OP', ')')
        expr = { kind: 'call', callee: expr, args, line }
        continue
      }
      if (check('OP', '[')) {
        const line = advance().line
        const index = parseExpression()
        expect('OP', ']')
        expr = { kind: 'index', target: expr, index, line }
        continue
      }
      if (check('OP', '.')) {
        const line = advance().line
        const name = expect('NAME').value
        expr = { kind: 'attr', target: expr, name, line }
        continue
      }
      break
    }
    return expr
  }

  function parseAtom(): Expr {
    const token = current()
    const line = token.line

    if (token.type === 'NUMBER') {
      advance()
      return {
        kind: 'num',
        value: Number(token.value),
        isFloat: token.value.includes('.'),
        line,
      }
    }
    if (token.type === 'STRING') {
      advance()
      return { kind: 'str', value: token.value, line }
    }
    if (token.type === 'FSTRING') {
      advance()
      return { kind: 'fstr', value: token.value, line }
    }
    if (token.type === 'NAME') {
      advance()
      return { kind: 'name', name: token.value, line }
    }
    if (token.type === 'KEYWORD') {
      if (token.value === 'True' || token.value === 'False') {
        advance()
        return { kind: 'bool', value: token.value === 'True', line }
      }
      if (token.value === 'None') {
        advance()
        return { kind: 'none', line }
      }
    }
    if (check('OP', '(')) {
      advance()
      const inner = parseExpression()
      expect('OP', ')')
      return inner
    }
    if (check('OP', '[')) {
      advance()
      const items: Expr[] = []
      if (!check('OP', ']')) {
        do {
          skipNewlines()
          items.push(parseExpression())
          skipNewlines()
        } while (match('OP', ','))
      }
      expect('OP', ']')
      return { kind: 'list', items, line }
    }

    // The single most common beginner error, given its own message.
    if (token.type === 'NEWLINE') {
      throw syntaxError('this line is not finished', line)
    }
    throw syntaxError(`unexpected '${token.value}'`, line)
  }

  // --- module --------------------------------------------------------------

  const program: Stmt[] = []
  skipNewlines()
  while (!check('EOF')) {
    program.push(parseStatement())
    skipNewlines()
  }
  return program
}
