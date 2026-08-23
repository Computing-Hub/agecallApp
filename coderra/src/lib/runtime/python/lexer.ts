import { syntaxError } from './errors'

/**
 * Tokeniser for the teaching subset of Python.
 *
 * Indentation is turned into INDENT / DEDENT tokens here so the parser can stay
 * simple. Tabs are expanded to four spaces rather than rejected — a student who
 * pastes tab-indented code should get a lesson, not a lecture.
 */

export type TokenType =
  | 'NUMBER'
  | 'STRING'
  | 'FSTRING'
  | 'NAME'
  | 'KEYWORD'
  | 'OP'
  | 'NEWLINE'
  | 'INDENT'
  | 'DEDENT'
  | 'EOF'

export type Token = {
  type: TokenType
  value: string
  line: number
}

const KEYWORDS = new Set([
  'if',
  'elif',
  'else',
  'while',
  'for',
  'in',
  'def',
  'return',
  'break',
  'continue',
  'and',
  'or',
  'not',
  'True',
  'False',
  'None',
  'pass',
])

const THREE_CHAR_OPS = ['//=', '**=']
const TWO_CHAR_OPS = ['==', '!=', '<=', '>=', '//', '**', '+=', '-=', '*=', '/=']
const ONE_CHAR_OPS = '+-*/%()[]:,.<>='

export function tokenise(source: string): Token[] {
  const tokens: Token[] = []
  const indents: number[] = [0]
  const lines = source.replace(/\r\n?/g, '\n').split('\n')

  // Depth of (), [] — a logical line continues across a physical newline inside them.
  let bracketDepth = 0
  let pendingIndentCheck = true

  for (let lineIndex = 0; lineIndex < lines.length; lineIndex += 1) {
    const rawLine = lines[lineIndex] ?? ''
    const lineNumber = lineIndex + 1
    const expanded = rawLine.replace(/\t/g, '    ')

    let column = 0

    if (bracketDepth === 0) {
      // Blank lines and comment-only lines carry no indentation meaning.
      const trimmed = expanded.trim()
      if (trimmed === '' || trimmed.startsWith('#')) continue

      while (expanded[column] === ' ') column += 1
      const indent = column
      const current = indents[indents.length - 1] ?? 0

      if (indent > current) {
        indents.push(indent)
        tokens.push({ type: 'INDENT', value: '', line: lineNumber })
      } else if (indent < current) {
        while ((indents[indents.length - 1] ?? 0) > indent) {
          indents.pop()
          tokens.push({ type: 'DEDENT', value: '', line: lineNumber })
        }
        if ((indents[indents.length - 1] ?? 0) !== indent) {
          throw syntaxError(
            'unindent does not match any outer indentation level',
            lineNumber,
          )
        }
      }
      pendingIndentCheck = false
    }

    while (column < expanded.length) {
      const char = expanded[column]!

      if (char === ' ') {
        column += 1
        continue
      }

      if (char === '#') break // comment runs to end of line

      // Strings, including f-strings.
      if (char === '"' || char === "'") {
        const { value, next } = readString(expanded, column, lineNumber)
        tokens.push({ type: 'STRING', value, line: lineNumber })
        column = next
        continue
      }

      if (
        (char === 'f' || char === 'F') &&
        (expanded[column + 1] === '"' || expanded[column + 1] === "'")
      ) {
        const { value, next } = readString(expanded, column + 1, lineNumber)
        tokens.push({ type: 'FSTRING', value, line: lineNumber })
        column = next
        continue
      }

      if (/[0-9]/.test(char)) {
        let end = column
        while (end < expanded.length && /[0-9_]/.test(expanded[end]!)) end += 1
        if (expanded[end] === '.' && /[0-9]/.test(expanded[end + 1] ?? '')) {
          end += 1
          while (end < expanded.length && /[0-9_]/.test(expanded[end]!)) end += 1
        }
        tokens.push({
          type: 'NUMBER',
          value: expanded.slice(column, end).replace(/_/g, ''),
          line: lineNumber,
        })
        column = end
        continue
      }

      if (/[A-Za-z_]/.test(char)) {
        let end = column
        while (end < expanded.length && /[A-Za-z0-9_]/.test(expanded[end]!)) end += 1
        const word = expanded.slice(column, end)
        tokens.push({
          type: KEYWORDS.has(word) ? 'KEYWORD' : 'NAME',
          value: word,
          line: lineNumber,
        })
        column = end
        continue
      }

      const three = expanded.slice(column, column + 3)
      if (THREE_CHAR_OPS.includes(three)) {
        tokens.push({ type: 'OP', value: three, line: lineNumber })
        column += 3
        continue
      }

      const two = expanded.slice(column, column + 2)
      if (TWO_CHAR_OPS.includes(two)) {
        tokens.push({ type: 'OP', value: two, line: lineNumber })
        column += 2
        continue
      }

      if (ONE_CHAR_OPS.includes(char)) {
        if (char === '(' || char === '[') bracketDepth += 1
        if (char === ')' || char === ']') bracketDepth = Math.max(0, bracketDepth - 1)
        tokens.push({ type: 'OP', value: char, line: lineNumber })
        column += 1
        continue
      }

      throw syntaxError(`invalid character '${char}'`, lineNumber)
    }

    if (bracketDepth === 0) {
      tokens.push({ type: 'NEWLINE', value: '', line: lineNumber })
      pendingIndentCheck = true
    }
  }

  if (bracketDepth > 0) {
    throw syntaxError("'(' was never closed", lines.length)
  }
  void pendingIndentCheck

  const lastLine = lines.length
  while (indents.length > 1) {
    indents.pop()
    tokens.push({ type: 'DEDENT', value: '', line: lastLine })
  }
  tokens.push({ type: 'EOF', value: '', line: lastLine })
  return tokens
}

function readString(
  text: string,
  start: number,
  line: number,
): { value: string; next: number } {
  const quote = text[start]!
  let index = start + 1
  let out = ''

  while (index < text.length) {
    const char = text[index]!
    if (char === '\\') {
      const escaped = text[index + 1]
      if (escaped === 'n') out += '\n'
      else if (escaped === 't') out += '\t'
      else if (escaped === '\\') out += '\\'
      else if (escaped === quote) out += quote
      else out += `\\${escaped ?? ''}`
      index += 2
      continue
    }
    if (char === quote) return { value: out, next: index + 1 }
    out += char
    index += 1
  }

  throw syntaxError('unterminated string literal', line)
}
