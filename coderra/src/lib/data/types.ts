/**
 * Domain types. These mirror prisma/schema.prisma but are hand-written so that the
 * rest of the app never imports a database client's generated types — which is what
 * keeps the Prisma adapter swappable.
 */

export type Role = 'ADMIN' | 'TUTOR' | 'PARENT' | 'STUDENT'
export type LessonFormat = 'ONE_TO_ONE' | 'SMALL_GROUP'
export type BookingType = 'INTRO' | 'SMALL_GROUP' | 'ONE_TO_ONE'
export type BookingStatus = 'REQUESTED' | 'CONFIRMED' | 'CANCELLED' | 'COMPLETED'
export type AttendanceState = 'PRESENT' | 'LATE' | 'ABSENT' | 'EXCUSED'
export type ProgressStatus = 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED'
export type PaymentStatus = 'PENDING' | 'PAID' | 'REFUNDED' | 'FAILED'
export type ActivityKind = 'WATCH' | 'TRY' | 'MODIFY' | 'DEBUG' | 'CREATE'
export type ExamBoard = 'NONE' | 'OCR' | 'AQA'

export type User = {
  id: string
  email: string
  passwordHash: string
  role: Role
  displayName: string
  isActive: boolean
  lastLoginAt: string | null
}

/** A user with the password hash removed. This is what leaves the data layer. */
export type PublicUser = Omit<User, 'passwordHash'>

export type ParentProfile = {
  id: string
  userId: string
  fullName: string
  phone: string | null
  country: string
}

export type StudentProfile = {
  id: string
  userId: string | null
  firstName: string
  yearGroup: string | null
  approxAge: number | null
}

export type TutorProfile = {
  id: string
  userId: string
  fullName: string
  headline: string | null
}

export type Guardianship = {
  id: string
  parentId: string
  studentId: string
  relationship: string
  isPrimary: boolean
  consentGivenAt: string | null
}

export type Course = {
  id: string
  programmeSlug: 'explorer' | 'coder' | 'gcse'
  slug: string
  title: string
  summary: string
  examBoard: ExamBoard
}

export type Lesson = {
  id: string
  courseId: string
  slug: string
  title: string
  /** One sentence, shown to the student as "Today's Mission". */
  mission: string
  sortOrder: number
}

export type Activity = {
  id: string
  lessonId: string
  kind: ActivityKind
  title: string
  instructions: string
  starterCode: string | null
  /** What this step teaches; the Code Coach uses it to ask the right question. */
  concepts: string[]
  isOptional: boolean
  sortOrder: number
  /** Optional expected stdout, used to tell a student their program did the job. */
  expectedOutput?: string | null
  /** Shown after a successful run, in place of a mark. */
  successNote?: string | null
}

export type Enrolment = {
  id: string
  studentId: string
  courseId: string
  format: LessonFormat
  status: 'ACTIVE' | 'PAUSED' | 'COMPLETED' | 'CANCELLED'
}

export type ClassSession = {
  id: string
  courseId: string | null
  tutorId: string
  startsAt: string
  durationMinutes: number
  format: LessonFormat
  capacity: number
  bookedCount: number
  isIntro: boolean
  priceMinor: number
  currency: 'GBP'
}

export type Booking = {
  id: string
  sessionId: string
  parentId: string
  studentId: string
  type: BookingType
  status: BookingStatus
  notes: string | null
  createdAt: string
}

export type Attendance = {
  id: string
  sessionId: string
  studentId: string
  state: AttendanceState
  recordedAt: string
}

export type ProgressRecord = {
  id: string
  studentId: string
  activityId: string
  status: ProgressStatus
  attempts: number
  lastCode: string | null
  completedAt: string | null
  updatedAt: string
}

export type TutorFeedback = {
  id: string
  studentId: string
  tutorId: string
  wentWell: string
  practise: string | null
  createdAt: string
}

export type Achievement = {
  id: string
  slug: string
  title: string
  description: string
}

export type StudentAchievement = {
  id: string
  studentId: string
  achievementId: string
  awardedAt: string
}

export type Payment = {
  id: string
  bookingId: string
  parentId: string
  amountMinor: number
  currency: 'GBP'
  provider: string
  providerRef: string | null
  status: PaymentStatus
  createdAt: string
}

/**
 * The onboarding questionnaire. Educational questions only — there is deliberately
 * no diagnosis, condition or medical field here, and there must never be one.
 */
export type LearningPreference = {
  id: string
  studentId: string
  priorExperience: string | null
  languagesUsed: string[]
  enjoys: string | null
  findsDifficult: string | null
  preferredFormat: LessonFormat | null
  preferredSessionMinutes: number | null
  instructionStyle: 'spoken' | 'written' | 'demonstration' | 'combination' | null
  helpsConcentration: string | null
  makesLearningHard: string | null
  reasonableAdjustments: string | null
  goals: string | null
  anythingElse: string | null
  updatedAt: string
}

export type Enquiry = {
  id: string
  parentName: string
  email: string
  phone: string | null
  studentAge: number | null
  yearGroup: string | null
  programme: string | null
  message: string
  createdAt: string
  handledAt: string | null
}

export type AuditEntry = {
  id: string
  actorId: string | null
  action: string
  subject: string | null
  detail: string | null
  createdAt: string
}
