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
 * The seam between business logic and storage.
 *
 * Services depend on this interface and never on a concrete adapter, so moving from
 * the seeded in-memory store to PostgreSQL is a configuration change rather than a
 * rewrite. Everything is async even where the memory adapter is synchronous, because
 * the real implementation will not be.
 */
export interface Repository {
  readonly kind: 'memory' | 'prisma'

  // Identity
  findUserByEmail(email: string): Promise<User | null>
  findUserById(id: string): Promise<User | null>
  recordLogin(userId: string, at: string): Promise<void>

  findParentByUserId(userId: string): Promise<ParentProfile | null>
  findParentById(id: string): Promise<ParentProfile | null>
  createParent(input: Omit<ParentProfile, 'id'>): Promise<ParentProfile>
  listParents(): Promise<ParentProfile[]>

  findStudentByUserId(userId: string): Promise<StudentProfile | null>
  findStudentById(id: string): Promise<StudentProfile | null>
  createStudent(input: Omit<StudentProfile, 'id'>): Promise<StudentProfile>
  listStudents(): Promise<StudentProfile[]>
  listStudentsForParent(parentId: string): Promise<StudentProfile[]>

  findTutorById(id: string): Promise<TutorProfile | null>
  listTutors(): Promise<TutorProfile[]>

  createGuardianship(input: Omit<Guardianship, 'id'>): Promise<Guardianship>
  /** The authorisation primitive: is this parent a guardian of this student? */
  isGuardianOf(parentId: string, studentId: string): Promise<boolean>

  // Curriculum
  listCourses(): Promise<Course[]>
  findCourseById(id: string): Promise<Course | null>
  listLessonsForCourse(courseId: string): Promise<Lesson[]>
  findLessonById(id: string): Promise<Lesson | null>
  listActivitiesForLesson(lessonId: string): Promise<Activity[]>
  findActivityById(id: string): Promise<Activity | null>

  listEnrolmentsForStudent(studentId: string): Promise<Enrolment[]>

  // Scheduling
  listUpcomingSessions(fromIso: string): Promise<ClassSession[]>
  findSessionById(id: string): Promise<ClassSession | null>
  incrementSessionBookedCount(sessionId: string, by: number): Promise<void>

  createBooking(input: Omit<Booking, 'id'>): Promise<Booking>
  listBookingsForParent(parentId: string): Promise<Booking[]>
  listBookingsForStudent(studentId: string): Promise<Booking[]>
  listBookings(): Promise<Booking[]>

  listAttendanceForStudent(studentId: string): Promise<Attendance[]>

  // Progress
  listProgressForStudent(studentId: string): Promise<ProgressRecord[]>
  upsertProgress(
    input: Omit<ProgressRecord, 'id' | 'updatedAt'>,
  ): Promise<ProgressRecord>
  listFeedbackForStudent(studentId: string): Promise<TutorFeedback[]>
  createFeedback(input: Omit<TutorFeedback, 'id' | 'createdAt'>): Promise<TutorFeedback>

  listAchievements(): Promise<Achievement[]>
  listStudentAchievements(studentId: string): Promise<StudentAchievement[]>
  awardAchievement(studentId: string, achievementSlug: string): Promise<void>

  // Commerce
  createPayment(input: Omit<Payment, 'id' | 'createdAt'>): Promise<Payment>
  listPaymentsForParent(parentId: string): Promise<Payment[]>

  // Sensitive
  findLearningPreference(studentId: string): Promise<LearningPreference | null>
  saveLearningPreference(
    input: Omit<LearningPreference, 'id' | 'updatedAt'>,
  ): Promise<LearningPreference>

  createEnquiry(input: Omit<Enquiry, 'id' | 'createdAt' | 'handledAt'>): Promise<Enquiry>
  listEnquiries(): Promise<Enquiry[]>

  appendAudit(input: Omit<AuditEntry, 'id' | 'createdAt'>): Promise<void>
  listAudit(limit: number): Promise<AuditEntry[]>
}
