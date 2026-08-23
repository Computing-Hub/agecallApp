/**
 * Tutor profile. Every field here is a placeholder awaiting real copy and a real
 * photograph — the shape is right, the content needs replacing before launch.
 * Safeguarding fields hold a status and a date, never a certificate number.
 */
export const TUTOR = {
  name: 'Placeholder — tutor name',
  headline: 'Computer Science teacher · Jersey, Channel Islands',
  photoAlt: 'Photograph of the tutor',
  intro:
    'Placeholder biography. Two or three short paragraphs, written in the first person, explaining why you teach Computer Science this way and what a parent can expect from you. Warm and specific beats corporate — mention the thing you actually enjoy about teaching a student to debug their first program.',
  experience: [
    'Placeholder — years teaching Computer Science, and at which key stages',
    'Placeholder — GCSE Computer Science teaching and examining experience',
    'Placeholder — experience of small-group and one-to-one online teaching',
  ],
  qualifications: [
    'Placeholder — degree subject and institution',
    'Placeholder — teaching qualification',
    'Placeholder — any subject-specific certification',
  ],
  programming: [
    'Python',
    'JavaScript and TypeScript',
    'Web development (HTML, CSS)',
    'micro:bit and physical computing',
    'Databases and SQL',
  ],
  sendTraining: [
    'Placeholder — autism awareness / neurodiversity training, with provider and year',
    'Placeholder — ADHD in education training',
    'Placeholder — dyslexia-aware teaching training',
  ],
  safeguarding: {
    dbsStatus: 'Placeholder — enhanced check status',
    dbsCheckedAt: 'Placeholder — month and year',
    trainingStatus: 'Placeholder — safeguarding training level and renewal date',
    note: 'Parents may ask to see current certification before booking. We would rather you asked.',
  },
} as const

/** Testimonials are placeholders until real, consented quotes exist. */
export const TESTIMONIALS = [
  {
    quote:
      'Placeholder for a parent testimonial. Use a real quote once you have written permission, and say which programme the student was on.',
    attribution: 'Placeholder — parent of an Explorer student',
  },
  {
    quote:
      'Placeholder for a second testimonial, ideally about a specific change rather than general praise.',
    attribution: 'Placeholder — parent of a GCSE student',
  },
  {
    quote:
      'Placeholder for a third testimonial, ideally in a student’s own words with parental consent.',
    attribution: 'Placeholder — Coder student, age 14',
  },
] as const
