import type { CoachContext, CoachReply, CodeCoach } from './code-coach'

/**
 * The MVP Code Coach: rules, not a language model.
 *
 * No paid AI API is called anywhere in Phase 1. This reads the last error, the
 * student's source and the activity's concepts, and picks a response from the
 * escalation ladder. It is genuinely useful for the errors a beginner actually hits,
 * and — more importantly — it establishes the behaviour an LLM provider would later
 * have to match rather than the other way round.
 */

/** Errors a beginner meets in the first month, each answered with a question. */
const ERROR_COACHING: Record<
  string,
  { question: string; hint: (line: number | null) => string; explain: string }
> = {
  SyntaxError: {
    question:
      'Python could not read one of your lines. Which line does the message name, and what is different about it compared with the lines around it?',
    hint: (line) =>
      line
        ? `Look closely at the end of line ${line}. Lines that start a block — if, else, for, while, def — all finish with a colon.`
        : 'Look for a line that starts a block. Those lines all end with a colon.',
    explain:
      'A SyntaxError means Python could not understand the shape of your code, so it never ran at all. It is almost always a missing colon, an unclosed bracket or an unclosed quote.',
  },
  NameError: {
    question:
      'Python says it does not recognise a name. Where is that name given a value — and does that happen before the line it is used on?',
    hint: (line) =>
      line
        ? `Check the spelling of the name on line ${line} against where you created it. Python treats score and Score as two different things.`
        : 'Check the spelling of the name against where you created it — capital letters count.',
    explain:
      'A NameError means you used a name Python has never been told about. Either it is spelled differently from where you created it, or it is used before the line that creates it.',
  },
  TypeError: {
    question:
      'Two different kinds of value have been mixed here. Which of them is text, and which is a number?',
    hint: () =>
      'You can put a number inside str() to turn it into text, or give print() several things separated by commas and let it do the joining.',
    explain:
      'A TypeError means an operation was asked for that does not make sense for those types — most often adding a number to a piece of text.',
  },
  ZeroDivisionError: {
    question: 'What is the value of the thing you are dividing by at that moment?',
    hint: () =>
      'Before you divide, check whether the divisor could be 0, and decide what your program should do if it is.',
    explain:
      'Dividing by zero has no answer in maths, so Python stops rather than guessing.',
  },
  IndexError: {
    question:
      'How many items are in that list, and what is the largest position number you are allowed to ask for?',
    hint: () =>
      'The first item is at position 0, so a list of 3 items has positions 0, 1 and 2 — asking for [3] is one too far.',
    explain:
      'Positions in Python start at 0, so the last valid position is always one less than the length.',
  },
  ValueError: {
    question:
      'The value handed to that function was the wrong sort of thing. What exactly is in it at that point?',
    hint: () => 'Print the value on the line before, so you can see what it really contains.',
    explain:
      'A ValueError means the type was right but the content was not — like asking int() to convert "abc".',
  },
  TooManySteps: {
    question:
      'Your loop never finished. What would have to change inside the loop for its condition to eventually become False?',
    hint: () =>
      'Something the while condition looks at has to change inside the loop — often a counter that needs to go up by one each time round.',
    explain:
      'A while loop keeps going as long as its condition is True. If nothing inside the loop ever changes that condition, it runs forever.',
  },
  RecursionError: {
    question: 'When your function calls itself, what stops it calling itself again?',
    hint: () => 'A function that calls itself needs a case where it returns without calling itself.',
    explain: 'Without a stopping case, a function that calls itself never finishes.',
  },
}

function detectConceptGap(context: CoachContext): CoachReply | null {
  const source = context.source
  const concepts = context.concepts

  if (concepts.includes('elif') && !/\belif\b/.test(source) && context.attempts >= 2) {
    return {
      kind: 'question',
      message:
        'You have two possible answers at the moment. How many different answers do you want this program to be able to give?',
      followUp: 'If the answer is three, there is a keyword that sits between if and else.',
    }
  }

  if (concepts.includes('if') && !/\bif\b/.test(source)) {
    return {
      kind: 'question',
      message:
        'This step is about making the program decide something. Which line would it need in order to check a value before printing?',
    }
  }

  if (concepts.includes('print') && !/print\s*\(/.test(source)) {
    return {
      kind: 'hint',
      message:
        'Nothing in your program shows anything yet. Anything you want to see has to go inside print().',
    }
  }

  // Assignment used where a comparison was meant — very common, and invisible to
  // the interpreter because it is a SyntaxError only sometimes.
  if (/\bif\s+[A-Za-z_][A-Za-z0-9_]*\s*=[^=]/.test(source)) {
    return {
      kind: 'question',
      message:
        'Look at your if line. Are you asking whether two things are equal, or are you setting one to the other?',
      followUp: 'Asking uses two equals signs. Setting uses one.',
    }
  }

  return null
}

export const heuristicCoach: CodeCoach = {
  id: 'heuristic',

  async respond(context: CoachContext): Promise<CoachReply> {
    // 1. A program that did not run is the most useful thing to talk about.
    if (context.lastError) {
      const coaching = ERROR_COACHING[context.lastError.kind]
      const line = context.lastError.line

      if (!coaching) {
        return {
          kind: 'orient',
          message: `Python stopped with a ${context.lastError.kind}${line ? ` on line ${line}` : ''}. Read the message underneath your code and tell me which part of your program it is pointing at.`,
        }
      }

      // The ladder: orient, then question, then hint, then explain. Never further.
      if (context.hintsUsed === 0) {
        return {
          kind: 'orient',
          message: line
            ? `Your program stopped on line ${line}. Read that line out loud before changing anything — what is it trying to do?`
            : 'Your program stopped before it finished. Read the message underneath the code — what is it telling you?',
          followUp: 'Ask again if you want a nudge towards what to look for.',
        }
      }
      if (context.hintsUsed === 1) {
        return { kind: 'question', message: coaching.question }
      }
      if (context.hintsUsed === 2) {
        return { kind: 'hint', message: coaching.hint(line) }
      }
      return {
        kind: 'explain',
        message: coaching.explain,
        followUp:
          'If it still will not go, that is a good thing to bring to your next session — bring the exact message with you.',
      }
    }

    // 2. It ran, but did not do what the activity asked.
    if (
      context.expectedOutput &&
      context.lastOutput.join('\n').trim() !== context.expectedOutput.trim()
    ) {
      if (context.hintsUsed === 0) {
        return {
          kind: 'question',
          message:
            'Your program ran without an error, which is good — but the output is not what this step is after. What did you expect it to print, and what did it print instead?',
        }
      }
      return {
        kind: 'hint',
        message: `This step is looking for exactly: ${context.expectedOutput}`,
        followUp: 'Compare that with your output character by character — spaces and capitals count.',
      }
    }

    // 3. It ran and matched, or the step is open-ended. Look for a concept gap.
    const conceptGap = detectConceptGap(context)
    if (conceptGap) return conceptGap

    // 4. Nothing to fix. Say what is working rather than inventing a problem.
    if (context.lastOutput.length > 0) {
      return {
        kind: 'encourage',
        message:
          'That runs and it does something. If you want to push it further, try changing one value and predicting what will happen before you press Run.',
      }
    }

    return {
      kind: 'orient',
      message:
        'Press Run first and let us see what happens. It is fine if it breaks — that is information, not a mistake.',
    }
  },
}
