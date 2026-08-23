import 'server-only'
import { randomUUID } from 'node:crypto'
import { buildSeed, type SeedData } from './seed'
import type { Repository } from './repository'
import type {
  Achievement,
  Activity,
  Attendance,
  AuditEntry,
  Booking,
  ClassSession,
  Course,
  Enquiry,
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
 * The prototype store.
 *
 * Everything lives in module scope, which means it resets whenever the server
 * restarts. That is acceptable — and honest — for a Phase 1 demo, and it is exactly
 * why `lib/data/index.ts` refuses to select this adapter in production.
 *
 * Seeding is async (passwords are hashed with scrypt), so every method awaits a
 * single shared init promise rather than each racing to seed the store.
 */

type Store = SeedData & { enquiries: Enquiry[]; audit: AuditEntry[] }

let store: Store | null = null
let initialising: Promise<Store> | null = null

async function getStore(): Promise<Store> {
  if (store) return store
  if (!initialising) {
    initialising = buildSeed().then((seed) => {
      store = { ...seed, enquiries: [], audit: [] }
      return store
    })
  }
  return initialising
}

function id(prefix: string): string {
  return `${prefix}-${randomUUID().slice(0, 8)}`
}

function now(): string {
  return new Date().toISOString()
}

/** Copies on the way out so a caller cannot mutate the store by accident. */
function clone<T>(value: T): T {
  return structuredClone(value)
}

export const memoryRepository: Repository = {
  kind: 'memory',

  async findUserByEmail(email) {
    const s = await getStore()
    const found = s.users.find((u) => u.email.toLowerCase() === email.toLowerCase())
    return found ? clone(found) : null
  },

  async findUserById(userId) {
    const s = await getStore()
    const found = s.users.find((u) => u.id === userId)
    return found ? clone(found) : null
  },

  async recordLogin(userId, at) {
    const s = await getStore()
    const user = s.users.find((u) => u.id === userId)
    if (user) user.lastLoginAt = at
  },

  async findParentByUserId(userId) {
    const s = await getStore()
    const found = s.parents.find((p) => p.userId === userId)
    return found ? clone(found) : null
  },

  async findParentById(parentId) {
    const s = await getStore()
    const found = s.parents.find((p) => p.id === parentId)
    return found ? clone(found) : null
  },

  async createParent(input) {
    const s = await getStore()
    const parent: ParentProfile = { ...input, id: id('parent') }
    s.parents.push(parent)
    return clone(parent)
  },

  async listParents() {
    const s = await getStore()
    return clone(s.parents)
  },

  async findStudentByUserId(userId) {
    const s = await getStore()
    const found = s.students.find((st) => st.userId === userId)
    return found ? clone(found) : null
  },

  async findStudentById(studentId) {
    const s = await getStore()
    const found = s.students.find((st) => st.id === studentId)
    return found ? clone(found) : null
  },

  async createStudent(input) {
    const s = await getStore()
    const student: StudentProfile = { ...input, id: id('student') }
    s.students.push(student)
    return clone(student)
  },

  async listStudents() {
    const s = await getStore()
    return clone(s.students)
  },

  async listStudentsForParent(parentId) {
    const s = await getStore()
    const studentIds = s.guardianships
      .filter((g) => g.parentId === parentId)
      .map((g) => g.studentId)
    return clone(s.students.filter((st) => studentIds.includes(st.id)))
  },

  async findTutorById(tutorId) {
    const s = await getStore()
    const found = s.tutors.find((t) => t.id === tutorId)
    return found ? clone(found) : null
  },

  async listTutors() {
    const s = await getStore()
    return clone(s.tutors)
  },

  async createGuardianship(input) {
    const s = await getStore()
    const guardianship: Guardianship = { ...input, id: id('guardianship') }
    s.guardianships.push(guardianship)
    return clone(guardianship)
  },

  async isGuardianOf(parentId, studentId) {
    const s = await getStore()
    return s.guardianships.some(
      (g) => g.parentId === parentId && g.studentId === studentId,
    )
  },

  async listCourses() {
    const s = await getStore()
    return clone(s.courses)
  },

  async findCourseById(courseId) {
    const s = await getStore()
    const found = s.courses.find((c) => c.id === courseId)
    return found ? clone(found) : null
  },

  async listLessonsForCourse(courseId) {
    const s = await getStore()
    return clone(
      s.lessons
        .filter((l) => l.courseId === courseId)
        .sort((a, b) => a.sortOrder - b.sortOrder),
    )
  },

  async findLessonById(lessonId) {
    const s = await getStore()
    const found = s.lessons.find((l) => l.id === lessonId || l.slug === lessonId)
    return found ? clone(found) : null
  },

  async listActivitiesForLesson(lessonId) {
    const s = await getStore()
    return clone(
      s.activities
        .filter((a) => a.lessonId === lessonId)
        .sort((a, b) => a.sortOrder - b.sortOrder),
    )
  },

  async findActivityById(activityId) {
    const s = await getStore()
    const found = s.activities.find((a) => a.id === activityId)
    return found ? clone(found) : null
  },

  async listEnrolmentsForStudent(studentId) {
    const s = await getStore()
    return clone(s.enrolments.filter((e) => e.studentId === studentId))
  },

  async listUpcomingSessions(fromIso) {
    const s = await getStore()
    return clone(
      s.sessions
        .filter((session) => session.startsAt >= fromIso)
        .sort((a, b) => a.startsAt.localeCompare(b.startsAt)),
    )
  },

  async findSessionById(sessionId) {
    const s = await getStore()
    const found = s.sessions.find((session) => session.id === sessionId)
    return found ? clone(found) : null
  },

  async incrementSessionBookedCount(sessionId, by) {
    const s = await getStore()
    const session = s.sessions.find((item) => item.id === sessionId)
    if (session) session.bookedCount = Math.max(0, session.bookedCount + by)
  },

  async createBooking(input) {
    const s = await getStore()
    const booking: Booking = { ...input, id: id('booking') }
    s.bookings.push(booking)
    return clone(booking)
  },

  async listBookingsForParent(parentId) {
    const s = await getStore()
    return clone(s.bookings.filter((b) => b.parentId === parentId))
  },

  async listBookingsForStudent(studentId) {
    const s = await getStore()
    return clone(s.bookings.filter((b) => b.studentId === studentId))
  },

  async listBookings() {
    const s = await getStore()
    return clone(s.bookings)
  },

  async listAttendanceForStudent(studentId) {
    const s = await getStore()
    return clone(s.attendance.filter((a) => a.studentId === studentId))
  },

  async listProgressForStudent(studentId) {
    const s = await getStore()
    return clone(s.progress.filter((p) => p.studentId === studentId))
  },

  async upsertProgress(input) {
    const s = await getStore()
    const existing = s.progress.find(
      (p) => p.studentId === input.studentId && p.activityId === input.activityId,
    )
    if (existing) {
      Object.assign(existing, input, { updatedAt: now() })
      return clone(existing)
    }
    const record: ProgressRecord = { ...input, id: id('progress'), updatedAt: now() }
    s.progress.push(record)
    return clone(record)
  },

  async listFeedbackForStudent(studentId) {
    const s = await getStore()
    return clone(
      s.feedback
        .filter((f) => f.studentId === studentId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    )
  },

  async createFeedback(input) {
    const s = await getStore()
    const record: TutorFeedback = { ...input, id: id('feedback'), createdAt: now() }
    s.feedback.push(record)
    return clone(record)
  },

  async listAchievements() {
    const s = await getStore()
    return clone(s.achievements)
  },

  async listStudentAchievements(studentId) {
    const s = await getStore()
    return clone(s.studentAchievements.filter((a) => a.studentId === studentId))
  },

  async awardAchievement(studentId, achievementSlug) {
    const s = await getStore()
    const achievement = s.achievements.find((a) => a.slug === achievementSlug)
    if (!achievement) return
    const already = s.studentAchievements.some(
      (a) => a.studentId === studentId && a.achievementId === achievement.id,
    )
    if (already) return
    s.studentAchievements.push({
      id: id('student-achievement'),
      studentId,
      achievementId: achievement.id,
      awardedAt: now(),
    })
  },

  async createPayment(input) {
    const s = await getStore()
    const payment: Payment = { ...input, id: id('payment'), createdAt: now() }
    s.payments.push(payment)
    return clone(payment)
  },

  async listPaymentsForParent(parentId) {
    const s = await getStore()
    return clone(
      s.payments
        .filter((p) => p.parentId === parentId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    )
  },

  async findLearningPreference(studentId) {
    const s = await getStore()
    const found = s.preferences.find((p) => p.studentId === studentId)
    return found ? clone(found) : null
  },

  async saveLearningPreference(input) {
    const s = await getStore()
    const existing = s.preferences.find((p) => p.studentId === input.studentId)
    if (existing) {
      Object.assign(existing, input, { updatedAt: now() })
      return clone(existing)
    }
    const record: LearningPreference = {
      ...input,
      id: id('preference'),
      updatedAt: now(),
    }
    s.preferences.push(record)
    return clone(record)
  },

  async createEnquiry(input) {
    const s = await getStore()
    const enquiry: Enquiry = {
      ...input,
      id: id('enquiry'),
      createdAt: now(),
      handledAt: null,
    }
    s.enquiries.push(enquiry)
    return clone(enquiry)
  },

  async listEnquiries() {
    const s = await getStore()
    return clone(
      [...s.enquiries].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    )
  },

  async appendAudit(input) {
    const s = await getStore()
    s.audit.push({ ...input, id: id('audit'), createdAt: now() })
  },

  async listAudit(limit) {
    const s = await getStore()
    return clone(
      [...s.audit].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, limit),
    )
  },
}

/* Re-exported so the type imports above are not unused in adapters that grow later. */
export type MemoryTypes = {
  Achievement: Achievement
  Activity: Activity
  Attendance: Attendance
  Course: Course
  Enrolment: Enrolment
  Lesson: Lesson
  ClassSession: ClassSession
  StudentAchievement: StudentAchievement
  TutorProfile: TutorProfile
  User: User
}
