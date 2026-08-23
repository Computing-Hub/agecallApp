/** AST for the teaching subset. Every node carries the line it came from so an
 *  error can point a student at the right place. */

export type Expr =
  | { kind: 'num'; value: number; isFloat: boolean; line: number }
  | { kind: 'str'; value: string; line: number }
  | { kind: 'fstr'; value: string; line: number }
  | { kind: 'bool'; value: boolean; line: number }
  | { kind: 'none'; line: number }
  | { kind: 'name'; name: string; line: number }
  | { kind: 'list'; items: Expr[]; line: number }
  | { kind: 'unary'; op: '-' | 'not'; operand: Expr; line: number }
  | { kind: 'binary'; op: string; left: Expr; right: Expr; line: number }
  | { kind: 'compare'; op: string; left: Expr; right: Expr; line: number }
  | { kind: 'logical'; op: 'and' | 'or'; left: Expr; right: Expr; line: number }
  | { kind: 'call'; callee: Expr; args: Expr[]; line: number }
  | { kind: 'index'; target: Expr; index: Expr; line: number }
  | { kind: 'attr'; target: Expr; name: string; line: number }

export type Stmt =
  | { kind: 'expr'; expr: Expr; line: number }
  | { kind: 'assign'; target: string; value: Expr; line: number }
  | { kind: 'augassign'; target: string; op: string; value: Expr; line: number }
  | { kind: 'indexAssign'; target: Expr; index: Expr; value: Expr; line: number }
  | {
      kind: 'if'
      branches: { test: Expr; body: Stmt[] }[]
      orelse: Stmt[] | null
      line: number
    }
  | { kind: 'while'; test: Expr; body: Stmt[]; line: number }
  | { kind: 'for'; target: string; iterable: Expr; body: Stmt[]; line: number }
  | { kind: 'def'; name: string; params: string[]; body: Stmt[]; line: number }
  | { kind: 'return'; value: Expr | null; line: number }
  | { kind: 'break'; line: number }
  | { kind: 'continue'; line: number }
  | { kind: 'pass'; line: number }
