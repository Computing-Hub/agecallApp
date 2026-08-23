export type Faq = { question: string; answer: string }

export const FAQS: readonly Faq[] = [
  {
    question: 'Does my child need a diagnosis to join?',
    answer:
      'No. We do not ask for one and we do not need one. Sessions are designed for learners who find a conventional classroom difficult, whatever the reason. If a diagnosis exists and you want to mention what helps, you are welcome to — but it is never a requirement.',
  },
  {
    question: 'Does my child have to turn their camera on?',
    answer:
      'No. Camera is optional in every session, including one-to-one. Plenty of students learn better without one, and it makes no difference to how much they get out of a lesson.',
  },
  {
    question: 'What if my child does not want to speak?',
    answer:
      'That is fine. Answering in the chat, sharing a screen, or simply running the code all count. Students are never cold-called or put on the spot.',
  },
  {
    question: 'What equipment do we need?',
    answer:
      'A laptop, desktop or Chromebook with a browser and a stable internet connection. A separate keyboard and mouse help. Tablets work for the discussion parts but typing code on one is hard going, so we would not recommend it as the only device.',
  },
  {
    question: 'How are small groups put together?',
    answer:
      'By what students are working on and how they like to work, not by age alone. A quieter group of three is a better fit for some students than a group of six, and we would rather wait a week to place someone correctly than fill a slot.',
  },
  {
    question: 'What happens in the introductory session?',
    answer:
      'Thirty minutes, free, one-to-one. We look at something your child already enjoys, try a small piece of code together, and I tell you honestly which programme I think fits — including if I think another provider or nothing at all is the better answer.',
  },
  {
    question: 'Can we pause or stop?',
    answer:
      'Yes. Sessions are booked ahead rather than tied to a long contract, and you can pause a block. If something is not working, telling us early means we can change it.',
  },
  {
    question: 'Are lessons recorded?',
    answer:
      'No, lessons are not recorded by default. If a recording would genuinely help a specific student, it is agreed with the parent or guardian in advance and covered by our recording policy. See the safeguarding page for detail.',
  },
  {
    question: 'Will this help with school work?',
    answer:
      'For GCSE students, directly — we work on the specification, the exam technique and the programming task. For younger students the honest answer is that confidence transfers first and marks follow later.',
  },
  {
    question: 'Do you teach anything other than Computer Science?',
    answer:
      'This service is Computer Science and programming only. Coderra offers other courses, and we would rather do one subject properly than several partly.',
  },
] as const
