import type { Activity, Course, Lesson } from '@/lib/data/types'

/**
 * The example interactive lesson.
 *
 * This is authored here as content rather than typed into a database migration so it
 * can be reviewed and edited like the rest of the teaching material. The seed loads
 * it verbatim; a Phase 2 course-authoring tool would write the same shapes.
 *
 * Note how each activity maps onto one step of the teaching cycle, and how the
 * DEBUG step ships broken code deliberately — that is the lesson, not a mistake.
 */

export const SEED_COURSES: Course[] = [
  {
    id: 'course-coder-python',
    programmeSlug: 'coder',
    slug: 'python-foundations',
    title: 'Python Foundations',
    summary:
      'Variables, decisions, loops and functions — the core of programming, taught one small step at a time.',
    examBoard: 'NONE',
  },
  {
    id: 'course-explorer-first-code',
    programmeSlug: 'explorer',
    slug: 'first-code',
    title: 'First Code',
    summary: 'From blocks to your first typed lines of Python.',
    examBoard: 'NONE',
  },
]

export const SEED_LESSONS: Lesson[] = [
  {
    id: 'lesson-python-decisions',
    courseId: 'course-coder-python',
    slug: 'python-decisions',
    title: 'Python Decisions',
    mission: 'Teach a program to make a decision, and then make it give better advice.',
    sortOrder: 2,
  },
  {
    id: 'lesson-python-variables',
    courseId: 'course-coder-python',
    slug: 'python-variables',
    title: 'Storing Things',
    mission: 'Store a value in a variable and use it more than once.',
    sortOrder: 1,
  },
  {
    id: 'lesson-python-loops',
    courseId: 'course-coder-python',
    slug: 'python-loops',
    title: 'Repeating Things',
    mission: 'Make the computer do the boring part for you.',
    sortOrder: 3,
  },
]

export const SEED_ACTIVITIES: Activity[] = [
  {
    id: 'activity-decisions-1',
    lessonId: 'lesson-python-decisions',
    kind: 'WATCH',
    title: 'Watch',
    instructions:
      'Read this program, then press Run. It checks whether the temperature is above 25 and says something different depending on the answer.\n\nYou do not have to change anything in this step. Watching is the step.',
    starterCode: `temperature = 28

if temperature > 25:
    print("It's warm today!")
else:
    print("It's quite cool.")`,
    concepts: ['variable', 'if', 'else', 'comparison'],
    isOptional: false,
    sortOrder: 1,
    expectedOutput: "It's warm today!",
    successNote:
      'That is a program making a decision. Everything else in this lesson builds on those six lines.',
  },
  {
    id: 'activity-decisions-2',
    lessonId: 'lesson-python-decisions',
    kind: 'TRY',
    title: 'Try',
    instructions:
      'Now run the same program yourself.\n\nBefore you press Run, say what you think it will print. Then press Run and see if you were right.',
    starterCode: `temperature = 28

if temperature > 25:
    print("It's warm today!")
else:
    print("It's quite cool.")`,
    concepts: ['if', 'print'],
    isOptional: false,
    sortOrder: 2,
    expectedOutput: "It's warm today!",
    successNote: 'Predicting before running is the habit that makes debugging easy later.',
  },
  {
    id: 'activity-decisions-3',
    lessonId: 'lesson-python-decisions',
    kind: 'MODIFY',
    title: 'Modify',
    instructions:
      'Change the temperature to 12 and run it again.\n\nWhat do you expect this time? The program should now take the other path and print the cool message.',
    starterCode: `temperature = 28

if temperature > 25:
    print("It's warm today!")
else:
    print("It's quite cool.")`,
    concepts: ['variable', 'else', 'comparison'],
    isOptional: false,
    sortOrder: 3,
    expectedOutput: "It's quite cool.",
    successNote:
      'One number changed and the program did something completely different. That is what the `if` is for.',
  },
  {
    id: 'activity-decisions-4',
    lessonId: 'lesson-python-decisions',
    kind: 'DEBUG',
    title: 'Debug',
    instructions:
      'This version has a deliberate mistake in it. Press Run and read the error message before you change anything.\n\nThe message tells you the line number. Go and look at that line. What is missing compared with the working version you have just seen?',
    starterCode: `temperature = 30

if temperature > 25
    print("It's warm today!")
else:
    print("It's quite cool.")`,
    concepts: ['syntax', 'colon', 'error message'],
    isOptional: false,
    sortOrder: 4,
    expectedOutput: "It's warm today!",
    successNote:
      'You have just read an error message and fixed the code it pointed at. That is most of what debugging is.',
  },
  {
    id: 'activity-decisions-5',
    lessonId: 'lesson-python-decisions',
    kind: 'CREATE',
    title: 'Create',
    instructions:
      'Now make it your own: write a program that tells someone what to wear.\n\nUse at least one `if` and one `else`. It can say anything you like — there is no single right answer here.\n\nOptional extension, only if you want it: add an `elif` so there are three different answers instead of two.',
    starterCode: `temperature = 18

# Write your weather adviser below.
# Try: if it is above 20, suggest a t-shirt. Otherwise suggest a jumper.
`,
    concepts: ['if', 'elif', 'else', 'print', 'design'],
    isOptional: false,
    sortOrder: 5,
    expectedOutput: null,
    successNote:
      'You designed that one yourself. Nobody told you what the messages should say.',
  },
]

export function seedLessonSlug(): string {
  return 'lesson-python-decisions'
}
