import 'server-only'
import { hashPassword } from '@/lib/auth/password'
import {
  SEED_ACTIVITIES,
  SEED_COURSES,
  SEED_LESSONS,
} from '@/lib/content/lessons'
import type {
  Achievement,
  Activity,
  Attendance,
  Booking,
  ClassSession,
  Course,
  Enrolment,
  Guardianship,
  LearningPreference,
  Lesson,
  ParentProfile,
  Payment,
  ProgressRecord,
  StudentAchievement,
  StudentProfile,
  TutorFeedback,
  TutorProfile,
  User,
} from './types'

/**
 * Demo data for the prototype store.
 *
 * The passwords below are published in the README and shown on the sign-in page.
 * That is safe because this seed only ever runs against the in-memory adapter,
 * which refuses to start in production (see lib/data/index.ts).
 */
export const DEMO_ACCOUNTS = [
  { email: 'alex@example.com', password: 'student-demo', role: 'Student' },
  { email: 'parent@example.com', password: 'parent-demo', role: 'Parent' },
  { email: 'tutor@coderra.je', password: 'tutor-demo', role: 'Tutor' },
  { email: 'admin@coderra.je', password: 'admin-demo', role: 'Admin' },
] as const

/** Dates are generated relative to now so the demo never shows a stale timetable. */
function relativeDay(days: number, hour: number, minute = 0): string {
  const date = new Date()
  date.setDate(date.getDate() + days)
  date.setHours(hour, minute, 0, 0)
  return date.toISOString()
}

export type SeedData = {
  users: User[]
  parents: ParentProfile[]
  students: StudentProfile[]
  tutors: TutorProfile[]
  guardianships: Guardianship[]
  courses: Course[]
  lessons: Lesson[]
  activities: Activity[]
  enrolments: Enrolment[]
  sessions: ClassSession[]
  bookings: Booking[]
  attendance: Attendance[]
  progress: ProgressRecord[]
  feedback: TutorFeedback[]
  achievements: Achievement[]
  studentAchievements: StudentAchievement[]
  payments: Payment[]
  preferences: LearningPreference[]
}

export async function buildSeed(): Promise<SeedData> {
  const [studentHash, parentHash, tutorHash, adminHash] = await Promise.all([
    hashPassword('student-demo'),
    hashPassword('parent-demo'),
    hashPassword('tutor-demo'),
    hashPassword('admin-demo'),
  ])

  const users: User[] = [
    {
      id: 'user-student-alex',
      email: 'alex@example.com',
      passwordHash: studentHash,
      role: 'STUDENT',
      displayName: 'Alex',
      isActive: true,
      lastLoginAt: null,
    },
    {
      id: 'user-parent-jo',
      email: 'parent@example.com',
      passwordHash: parentHash,
      role: 'PARENT',
      displayName: 'Jo Rivers',
      isActive: true,
      lastLoginAt: null,
    },
    {
      id: 'user-tutor',
      email: 'tutor@coderra.je',
      passwordHash: tutorHash,
      role: 'TUTOR',
      displayName: 'The tutor',
      isActive: true,
      lastLoginAt: null,
    },
    {
      id: 'user-admin',
      email: 'admin@coderra.je',
      passwordHash: adminHash,
      role: 'ADMIN',
      displayName: 'Coderra admin',
      isActive: true,
      lastLoginAt: null,
    },
  ]

  const parents: ParentProfile[] = [
    {
      id: 'parent-jo',
      userId: 'user-parent-jo',
      fullName: 'Jo Rivers',
      phone: null,
      country: 'JE',
    },
  ]

  const students: StudentProfile[] = [
    {
      id: 'student-alex',
      userId: 'user-student-alex',
      firstName: 'Alex',
      yearGroup: 'Year 9',
      approxAge: 13,
    },
    {
      id: 'student-sam',
      userId: null,
      firstName: 'Sam',
      yearGroup: 'Year 6',
      approxAge: 10,
    },
  ]

  const tutors: TutorProfile[] = [
    {
      id: 'tutor-1',
      userId: 'user-tutor',
      fullName: 'The tutor',
      headline: 'Computer Science teacher · Jersey',
    },
  ]

  const guardianships: Guardianship[] = [
    {
      id: 'guardianship-1',
      parentId: 'parent-jo',
      studentId: 'student-alex',
      relationship: 'parent',
      isPrimary: true,
      consentGivenAt: relativeDay(-40, 9),
    },
    {
      id: 'guardianship-2',
      parentId: 'parent-jo',
      studentId: 'student-sam',
      relationship: 'parent',
      isPrimary: true,
      consentGivenAt: relativeDay(-40, 9),
    },
  ]

  const sessions: ClassSession[] = [
    {
      id: 'session-intro-1',
      courseId: null,
      tutorId: 'tutor-1',
      startsAt: relativeDay(3, 16, 30),
      durationMinutes: 30,
      format: 'ONE_TO_ONE',
      capacity: 1,
      bookedCount: 0,
      isIntro: true,
      priceMinor: 0,
      currency: 'GBP',
    },
    {
      id: 'session-intro-2',
      courseId: null,
      tutorId: 'tutor-1',
      startsAt: relativeDay(4, 17, 15),
      durationMinutes: 30,
      format: 'ONE_TO_ONE',
      capacity: 1,
      bookedCount: 0,
      isIntro: true,
      priceMinor: 0,
      currency: 'GBP',
    },
    {
      id: 'session-intro-3',
      courseId: null,
      tutorId: 'tutor-1',
      startsAt: relativeDay(6, 10, 0),
      durationMinutes: 30,
      format: 'ONE_TO_ONE',
      capacity: 1,
      bookedCount: 0,
      isIntro: true,
      priceMinor: 0,
      currency: 'GBP',
    },
    {
      id: 'session-group-1',
      courseId: 'course-coder-python',
      tutorId: 'tutor-1',
      startsAt: relativeDay(2, 17, 0),
      durationMinutes: 45,
      format: 'SMALL_GROUP',
      capacity: 6,
      bookedCount: 4,
      isIntro: false,
      priceMinor: 2200,
      currency: 'GBP',
    },
    {
      id: 'session-group-2',
      courseId: 'course-explorer-first-code',
      tutorId: 'tutor-1',
      startsAt: relativeDay(5, 16, 0),
      durationMinutes: 45,
      format: 'SMALL_GROUP',
      capacity: 6,
      bookedCount: 5,
      isIntro: false,
      priceMinor: 2200,
      currency: 'GBP',
    },
    {
      id: 'session-group-3',
      courseId: 'course-coder-python',
      tutorId: 'tutor-1',
      startsAt: relativeDay(9, 17, 0),
      durationMinutes: 45,
      format: 'SMALL_GROUP',
      capacity: 6,
      bookedCount: 2,
      isIntro: false,
      priceMinor: 2200,
      currency: 'GBP',
    },
    {
      id: 'session-solo-1',
      courseId: 'course-coder-python',
      tutorId: 'tutor-1',
      startsAt: relativeDay(3, 18, 0),
      durationMinutes: 45,
      format: 'ONE_TO_ONE',
      capacity: 1,
      bookedCount: 0,
      isIntro: false,
      priceMinor: 4000,
      currency: 'GBP',
    },
    {
      id: 'session-solo-2',
      courseId: 'course-coder-python',
      tutorId: 'tutor-1',
      startsAt: relativeDay(7, 18, 0),
      durationMinutes: 45,
      format: 'ONE_TO_ONE',
      capacity: 1,
      bookedCount: 0,
      isIntro: false,
      priceMinor: 4000,
      currency: 'GBP',
    },
  ]

  const bookings: Booking[] = [
    {
      id: 'booking-1',
      sessionId: 'session-group-1',
      parentId: 'parent-jo',
      studentId: 'student-alex',
      type: 'SMALL_GROUP',
      status: 'CONFIRMED',
      notes: null,
      createdAt: relativeDay(-7, 20),
    },
    {
      id: 'booking-2',
      sessionId: 'session-group-3',
      parentId: 'parent-jo',
      studentId: 'student-alex',
      type: 'SMALL_GROUP',
      status: 'CONFIRMED',
      notes: null,
      createdAt: relativeDay(-7, 20),
    },
  ]

  const attendance: Attendance[] = [
    {
      id: 'attendance-1',
      sessionId: 'session-group-1',
      studentId: 'student-alex',
      state: 'PRESENT',
      recordedAt: relativeDay(-5, 17, 45),
    },
    {
      id: 'attendance-2',
      sessionId: 'session-group-3',
      studentId: 'student-alex',
      state: 'PRESENT',
      recordedAt: relativeDay(-12, 17, 45),
    },
  ]

  // Alex has finished the Watch step and started the Try step, so the dashboard
  // opens on "Step 2 of 5" — the state worth seeing, because it exercises both the
  // completed and the in-progress rendering.
  const progress: ProgressRecord[] = [
    {
      id: 'progress-1',
      studentId: 'student-alex',
      activityId: 'activity-decisions-1',
      status: 'COMPLETED',
      attempts: 1,
      lastCode: null,
      completedAt: relativeDay(-2, 17, 20),
      updatedAt: relativeDay(-2, 17, 20),
    },
    {
      id: 'progress-2',
      studentId: 'student-alex',
      activityId: 'activity-decisions-2',
      status: 'IN_PROGRESS',
      attempts: 1,
      lastCode: null,
      completedAt: null,
      updatedAt: relativeDay(-2, 17, 30),
    },
  ]

  const feedback: TutorFeedback[] = [
    {
      id: 'feedback-1',
      studentId: 'student-alex',
      tutorId: 'tutor-1',
      wentWell:
        'Alex read the error message before touching the code, which is exactly the habit we are building. Explained what the else branch does in their own words.',
      practise:
        'Comparison operators — worth five minutes on the difference between > and >= before next week.',
      createdAt: relativeDay(-5, 18, 30),
    },
    {
      id: 'feedback-2',
      studentId: 'student-alex',
      tutorId: 'tutor-1',
      wentWell:
        'Stayed with a bug for four minutes without asking for help, then found it. That is real progress from last month.',
      practise: null,
      createdAt: relativeDay(-12, 18, 30),
    },
  ]

  // Effort-based and personal. Nothing here compares one student with another.
  const achievements: Achievement[] = [
    {
      id: 'achievement-first-program',
      slug: 'first-program',
      title: 'First program run',
      description: 'You wrote a program and made it work.',
    },
    {
      id: 'achievement-first-bug',
      slug: 'first-bug-fixed',
      title: 'First bug fixed',
      description: 'You read an error message and fixed what it pointed at.',
    },
    {
      id: 'achievement-stuck-with-it',
      slug: 'stuck-with-it',
      title: 'Stuck with it',
      description: 'You kept going after something did not work first time.',
    },
    {
      id: 'achievement-own-design',
      slug: 'own-design',
      title: 'Your own design',
      description: 'You built something nobody gave you the answer to.',
    },
  ]

  const studentAchievements: StudentAchievement[] = [
    {
      id: 'student-achievement-1',
      studentId: 'student-alex',
      achievementId: 'achievement-first-program',
      awardedAt: relativeDay(-30, 17),
    },
    {
      id: 'student-achievement-2',
      studentId: 'student-alex',
      achievementId: 'achievement-first-bug',
      awardedAt: relativeDay(-16, 17),
    },
    {
      id: 'student-achievement-3',
      studentId: 'student-alex',
      achievementId: 'achievement-stuck-with-it',
      awardedAt: relativeDay(-5, 17),
    },
  ]

  const payments: Payment[] = [
    {
      id: 'payment-1',
      bookingId: 'booking-1',
      parentId: 'parent-jo',
      amountMinor: 2200,
      currency: 'GBP',
      provider: 'manual',
      providerRef: 'INV-1042',
      status: 'PAID',
      createdAt: relativeDay(-7, 20, 5),
    },
    {
      id: 'payment-2',
      bookingId: 'booking-2',
      parentId: 'parent-jo',
      amountMinor: 2200,
      currency: 'GBP',
      provider: 'manual',
      providerRef: 'INV-1043',
      status: 'PENDING',
      createdAt: relativeDay(-1, 9, 15),
    },
  ]

  const preferences: LearningPreference[] = [
    {
      id: 'preference-alex',
      studentId: 'student-alex',
      priorExperience: 'Scratch at primary school, and a bit of Python at home.',
      languagesUsed: ['Scratch', 'Python'],
      enjoys: 'Making games, and anything where you can see the result straight away.',
      findsDifficult: 'Long written questions, and starting when the task is open-ended.',
      preferredFormat: 'SMALL_GROUP',
      preferredSessionMinutes: 45,
      instructionStyle: 'demonstration',
      helpsConcentration: 'Knowing exactly how long something will take. A short break halfway.',
      makesLearningHard: 'Being put on the spot, and background noise.',
      reasonableAdjustments:
        'Camera off. Please put instructions in the chat as well as saying them.',
      goals: 'To feel calm about the programming task in the GCSE.',
      anythingElse: 'Has good days and bad days. A quiet session is still a useful session.',
      updatedAt: relativeDay(-40, 9),
    },
  ]

  const enrolments: Enrolment[] = [
    {
      id: 'enrolment-1',
      studentId: 'student-alex',
      courseId: 'course-coder-python',
      format: 'SMALL_GROUP',
      status: 'ACTIVE',
    },
  ]

  return {
    users,
    parents,
    students,
    tutors,
    guardianships,
    courses: [...SEED_COURSES],
    lessons: [...SEED_LESSONS],
    activities: [...SEED_ACTIVITIES],
    enrolments,
    sessions,
    bookings,
    attendance,
    progress,
    feedback,
    achievements,
    studentAchievements,
    payments,
    preferences,
  }
}
