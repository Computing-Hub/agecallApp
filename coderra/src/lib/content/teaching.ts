/** The five-step teaching cycle, used on the homepage, the How we teach page and
 *  inside the lesson player itself — so the site and the product agree. */
export const TEACHING_CYCLE = [
  {
    step: 1,
    key: 'see',
    title: 'See it',
    short: 'Watch',
    description: 'The teacher demonstrates one small idea, and only that idea.',
    detail:
      'A short live demonstration with the code on screen. Nothing is hidden and nothing is assumed. The student is not asked to do anything yet, which means they can just watch.',
  },
  {
    step: 2,
    key: 'try',
    title: 'Try it',
    short: 'Try',
    description: 'The student runs the same example themselves.',
    detail:
      'The example is already there. Running it and seeing the expected output is the whole task. This is where the idea becomes real rather than theoretical.',
  },
  {
    step: 3,
    key: 'change',
    title: 'Change it',
    short: 'Modify',
    description: 'The student changes one part and predicts what will happen.',
    detail:
      'Small, safe edits. Change a number, change a word, change a comparison. Predicting first and then checking is how understanding gets built.',
  },
  {
    step: 4,
    key: 'debug',
    title: 'Debug it',
    short: 'Debug',
    description: 'A deliberate mistake is put in, and the student finds it.',
    detail:
      'Debugging is taught on purpose, not treated as failure. A student who can read an error message calmly has a skill that outlasts any single topic.',
  },
  {
    step: 5,
    key: 'create',
    title: 'Create it',
    short: 'Create',
    description: 'The student uses the idea in something of their own.',
    detail:
      'A short, open task with a clear finish line. There is always an optional extension for anyone who wants to keep going, and never a penalty for stopping at the main task.',
  },
] as const

export const TEACHING_PRINCIPLES = [
  {
    title: 'Small achievable steps',
    body: 'A lesson is a sequence of steps that each fit in working memory. Nobody is asked to hold six new things at once.',
  },
  {
    title: 'Predictable structure',
    body: 'Every lesson runs in the same shape. Knowing what happens next removes a whole layer of worry before any code is written.',
  },
  {
    title: 'Student-controlled pacing',
    body: 'There is no timer and no race. A step is finished when it is understood, and it is fine to repeat one.',
  },
  {
    title: 'Reduced cognitive load',
    body: 'One idea per step, short instructions, and the example always visible. Screens stay uncluttered on purpose.',
  },
  {
    title: 'Multiple ways to respond',
    body: 'Speaking, typing in chat, sharing a screen or just running the code all count as answering. Camera is optional.',
  },
  {
    title: 'Debugging as learning',
    body: 'Errors are part of the subject, not evidence against the student. We read them together until they stop being frightening.',
  },
  {
    title: 'Immediate feedback',
    body: 'Code runs and answers back straight away. That fast loop is exactly why programming suits a lot of practical learners.',
  },
  {
    title: 'Optional extensions',
    body: 'Every activity has a harder version available for anyone who wants it, and it is genuinely optional.',
  },
] as const

/** Adjustments a student can ask for, listed plainly so nobody has to guess. */
export const SESSION_ADJUSTMENTS = [
  'Camera off is completely fine, in every session.',
  'Answer by typing in the chat instead of speaking.',
  'No cold-calling — you will not be picked on unexpectedly.',
  'Ask for the instruction in writing as well as spoken.',
  'Ask for a demonstration again, as many times as you need.',
  'Take a short break mid-session without explaining why.',
  'Share your screen, or do not — both work.',
] as const
