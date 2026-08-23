/**
 * Checks for the teaching Python interpreter.
 *
 * There is no test framework in this project yet, and adding one to an MVP that has
 * no other tests would be ceremony. This file is the exception because the
 * interpreter is the one piece of logic a student interacts with directly: if `6 / 2`
 * stops printing `3.0`, or the deliberate bug in the Debug activity stops reporting
 * line 2, a lesson silently teaches the wrong thing.
 *
 * Run with: npm run check:python
 */
import { interpret } from '../src/lib/runtime/python/interpreter'
import { SEED_ACTIVITIES } from '../src/lib/content/lessons'

type OutputCase = { source: string; expected: string; why: string }
type ErrorCase = { source: string; kind: string; line: number | null; why: string }

function activityCode(id: string): string {
  const activity = SEED_ACTIVITIES.find((item) => item.id === id)
  if (!activity?.starterCode) throw new Error(`No starter code for activity ${id}`)
  return activity.starterCode
}

/**
 * The first cases run the lesson's own starter code rather than a copy of it, so
 * editing the lesson content and breaking it cannot pass silently here.
 */
const OUTPUT_CASES: OutputCase[] = [
  {
    why: 'the Watch activity runs its own starter code',
    source: activityCode('activity-decisions-1'),
    expected: "It's warm today!",
  },
  {
    why: 'the Modify activity, set to the cool branch as the instructions ask',
    source: activityCode('activity-decisions-3').replace('temperature = 28', 'temperature = 12'),
    expected: "It's quite cool.",
  },
  { why: 'true division always gives a float', source: 'print(6 / 2)', expected: '3.0' },
  { why: 'floor division stays an int', source: 'print(7 // 2)', expected: '3' },
  { why: 'modulo', source: 'print(7 % 3)', expected: '1' },
  {
    why: 'modulo takes the sign of the divisor, unlike JavaScript',
    source: 'print(-7 % 3)',
    expected: '2',
  },
  { why: 'exponent is right-associative', source: 'print(2 ** 3 ** 2)', expected: '512' },
  { why: 'string concatenation', source: 'print("Hello " + "Sam")', expected: 'Hello Sam' },
  {
    why: 'print with several arguments joins with a space',
    source: 'lucky = 7\nprint("doubled is", lucky * 2)',
    expected: 'doubled is 14',
  },
  {
    why: 'f-strings interpolate names and expressions',
    source: 'name = "Alex"\nprint(f"Hi {name}, you are {3 + 4}")',
    expected: 'Hi Alex, you are 7',
  },
  {
    why: 'the GCSE trace question from the marketing page',
    source: `total = 0\nfor i in range(1, 6):\n    if i % 2 == 0:\n        total = total + i\nprint(total)`,
    expected: '6',
  },
  {
    why: 'functions, elif chains and return',
    source: `def advise(t):\n    if t > 25:\n        return "T-shirt"\n    elif t > 12:\n        return "Jumper"\n    else:\n        return "Coat"\nprint(advise(28))\nprint(advise(15))\nprint(advise(2))`,
    expected: 'T-shirt\nJumper\nCoat',
  },
  {
    why: 'while loops and augmented assignment',
    source: 'n = 0\nwhile n < 3:\n    print(n)\n    n += 1',
    expected: '0\n1\n2',
  },
  {
    why: 'lists, append, len and negative indexing',
    source: 'xs = [1, 2, 3]\nxs.append(4)\nprint(xs)\nprint(len(xs))\nprint(xs[0], xs[-1])',
    expected: '[1, 2, 3, 4]\n4\n1 4',
  },
  {
    why: 'boolean operators print as Python names',
    source: 'print(True and False, True or False, not True)',
    expected: 'False True False',
  },
  {
    why: 'string methods',
    source: 's = "hello world"\nprint(s.upper())\nprint(s.split(" "))',
    expected: "HELLO WORLD\n['hello', 'world']",
  },
  { why: 'membership', source: 'print(10 in [1, 10])', expected: 'True' },
  { why: 'iterating a string', source: 'for c in "abc":\n    print(c)', expected: 'a\nb\nc' },
]

const ERROR_CASES: ErrorCase[] = [
  {
    // The line number matters as much as the error: the Debug activity's whole
    // instruction is "the message tells you the line number, go and look at it".
    why: "the Debug activity's deliberate missing colon, reported on its own line",
    source: activityCode('activity-decisions-4'),
    kind: 'SyntaxError',
    line: 3,
  },
  { why: 'undefined name', source: 'print(nope)', kind: 'NameError', line: 1 },
  { why: 'divide by zero', source: 'print(1 / 0)', kind: 'ZeroDivisionError', line: 1 },
  {
    why: 'string plus number, the classic beginner mistake',
    source: 'print("age: " + 12)',
    kind: 'TypeError',
    line: 1,
  },
  { why: 'list index out of range', source: 'xs = [1]\nprint(xs[5])', kind: 'IndexError', line: 2 },
  {
    why: 'a runaway loop is stopped rather than freezing the tab',
    source: 'while True:\n    pass',
    kind: 'TooManySteps',
    line: null,
  },
  { why: 'int() of something that is not a number', source: 'print(int("abc"))', kind: 'ValueError', line: 1 },
  {
    why: 'input() explains itself instead of hanging',
    source: 'name = input("Name? ")',
    kind: 'TypeError',
    line: 1,
  },
]

let passed = 0
const failures: string[] = []

for (const testCase of OUTPUT_CASES) {
  const result = interpret(testCase.source)
  const actual = result.error
    ? `${result.error.kind}: ${result.error.message}`
    : result.output.join('\n')
  if (actual === testCase.expected) passed += 1
  else {
    failures.push(
      `${testCase.why}\n    expected: ${JSON.stringify(testCase.expected)}\n    actual:   ${JSON.stringify(actual)}`,
    )
  }
}

for (const testCase of ERROR_CASES) {
  const result = interpret(testCase.source)
  const kindMatches = result.error?.kind === testCase.kind
  const lineMatches = testCase.line === null || result.error?.line === testCase.line
  if (kindMatches && lineMatches) passed += 1
  else {
    failures.push(
      `${testCase.why}\n    expected: ${testCase.kind} on line ${testCase.line}\n    actual:   ${result.error?.kind ?? 'no error'} on line ${result.error?.line ?? '-'}`,
    )
  }
}

const total = OUTPUT_CASES.length + ERROR_CASES.length
if (failures.length > 0) {
  console.error(`\n${failures.length} of ${total} checks failed:\n`)
  for (const failure of failures) console.error(`  ✗ ${failure}\n`)
  process.exit(1)
}

console.log(`✓ ${passed}/${total} Python interpreter checks passed`)
