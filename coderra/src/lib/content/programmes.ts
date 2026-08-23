/**
 * Programme content. Kept as data rather than JSX so the same definitions can feed
 * the marketing pages, the booking form and, later, the course seed in the database.
 */

export type ProgrammeSlug = 'explorer' | 'coder' | 'gcse'

export type Programme = {
  slug: ProgrammeSlug
  name: string
  ages: string
  strapline: string
  summary: string
  /** What a learner actually does, in the order they meet it. */
  topics: readonly string[]
  /** Plain-language outcomes for a parent skim-reading the page. */
  outcomes: readonly string[]
  /** Who this pathway suits — framed as fit, never as a label. */
  goodFitWhen: readonly string[]
  focus: string
}

export const PROGRAMMES: readonly Programme[] = [
  {
    slug: 'explorer',
    name: 'Explorer',
    ages: 'Around 9–12',
    strapline: 'Confidence, experimentation and enjoyment.',
    summary:
      'A first look at how computers actually work, through things that move, light up and respond. Explorer is about finding out that you can make a computer do what you want.',
    topics: [
      'Scratch',
      'micro:bit',
      'Introduction to Python',
      'Making games',
      'Simple robotics',
      'Sensors and inputs',
      'Creative computing',
    ],
    outcomes: [
      'Builds a working program from a blank screen without needing to be rescued',
      'Reads an error message and has a first idea of what to try',
      'Explains what their own program does, in their own words',
      'Moves from blocks to a few lines of typed Python',
    ],
    goodFitWhen: [
      'They like making things but find written instructions heavy going',
      'They have tried a coding club and it moved too fast',
      'They enjoy computers at home but freeze when it is assessed',
    ],
    focus: 'Confidence first. Everything else follows it.',
  },
  {
    slug: 'coder',
    name: 'Coder',
    ages: 'Around 12–16',
    strapline: 'Real programming, built one small step at a time.',
    summary:
      'The core of programming, taught properly and slowly enough to stick. Coder takes a learner from copying an example to designing their own solution.',
    topics: [
      'Python',
      'Variables',
      'Selection (if / elif / else)',
      'Iteration (loops)',
      'Functions',
      'Algorithms',
      'Debugging',
      'Computational thinking',
      'Project work',
      'Introduction to web development',
    ],
    outcomes: [
      'Writes a program of 30–60 lines that solves a problem they chose',
      'Breaks a task into steps before opening the editor',
      'Finds their own bugs using the error message and print statements',
      'Understands why code is structured the way it is, not just that it works',
    ],
    goodFitWhen: [
      'They can code a bit but it feels like guesswork',
      'They understand ideas quickly but lose them in a busy classroom',
      'They want to build something specific and need the skills to get there',
    ],
    focus: 'From "it works and I do not know why" to "I designed this".',
  },
  {
    slug: 'gcse',
    name: 'GCSE Computer Science Support',
    ages: 'Year 9 onwards',
    strapline: 'Exam content, without the panic.',
    summary:
      'Targeted support alongside school for students taking GCSE Computer Science. We work on the parts that are actually causing trouble rather than re-teaching the whole syllabus.',
    topics: [
      'Programming',
      'Algorithms',
      'Computational thinking',
      'Computer systems',
      'Networks',
      'Cyber security',
      'Databases',
      'Boolean logic',
      'Exam technique',
      'Programming confidence',
    ],
    outcomes: [
      'Answers a written question in the shape the mark scheme expects',
      'Traces an algorithm on paper without losing track',
      'Approaches the programming task calmly and in stages',
      'Knows which topics are secure and which need another pass',
    ],
    goodFitWhen: [
      'The programming task is the part they dread',
      'They know the content but lose marks on how answers are written',
      'Coursework and revision have become a source of real anxiety',
    ],
    focus: 'Fix the specific gaps. Rebuild the confidence around them.',
  },
] as const

export function getProgramme(slug: ProgrammeSlug): Programme {
  const found = PROGRAMMES.find((p) => p.slug === slug)
  // The slug type makes this unreachable; the throw exists so a future typo in a
  // route file fails loudly at build time rather than rendering an empty page.
  if (!found) throw new Error(`Unknown programme: ${slug}`)
  return found
}

/**
 * Exam boards are modelled from the start so OCR and AQA pathways can diverge
 * later without a schema change. Today both share one course.
 */
export const EXAM_BOARDS = ['OCR', 'AQA'] as const
