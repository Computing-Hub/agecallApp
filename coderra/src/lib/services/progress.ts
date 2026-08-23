import 'server-only'
import { repository } from '@/lib/data'
import type { Activity, Lesson, ProgressRecord } from '@/lib/data/types'

/**
 * Progress is personal. Nothing in this module compares one student with another,
 * produces a score, or ranks anybody — by design, not by omission.
 */

export type LessonProgress = {
  lesson: Lesson
  activities: Activity[]
  records: Map<string, ProgressRecord>
  completedCount: number
  totalCount: number
  /** 1-based position of the step the student should do next. */
  currentStep: number
  currentActivity: Activity | null
  isComplete: boolean
}

export async function getLessonProgress(
  studentId: string,
  lessonId: string,
): Promise<LessonProgress | null> {
  const lesson = await repository.findLessonById(lessonId)
  if (!lesson) return null

  const activities = await repository.listActivitiesForLesson(lesson.id)
  const all = await repository.listProgressForStudent(studentId)
  const records = new Map(
    all
      .filter((record) => activities.some((activity) => activity.id === record.activityId))
      .map((record) => [record.activityId, record]),
  )

  const completedCount = activities.filter(
    (activity) => records.get(activity.id)?.status === 'COMPLETED',
  ).length

  // The next step is the first one not yet finished — not simply the count, so a
  // student who goes back and redoes step 2 is not pushed to the end.
  const nextIndex = activities.findIndex(
    (activity) => records.get(activity.id)?.status !== 'COMPLETED',
  )
  const isComplete = nextIndex === -1
  const currentIndex = isComplete ? activities.length - 1 : nextIndex

  return {
    lesson,
    activities,
    records,
    completedCount,
    totalCount: activities.length,
    currentStep: currentIndex + 1,
    currentActivity: activities[currentIndex] ?? null,
    isComplete,
  }
}

export type LessonSummary = {
  id: string
  title: string
  /** False while a lesson exists in the plan but has no activities authored yet. */
  hasContent: boolean
}

export type StudentOverview = {
  currentLesson: LessonProgress | null
  previousLesson: LessonSummary | null
  nextLesson: LessonSummary | null
}

/**
 * What the dashboard needs: one current lesson, and the lesson either side of it so
 * a student can look back without hunting through a course list.
 *
 * A lesson with no activities authored yet is never chosen as the current one — it
 * would show "step 0 of 0" and lead to an empty screen. It still appears as the
 * previous or next lesson, flagged so the dashboard knows not to link to it.
 */
export async function getStudentOverview(studentId: string): Promise<StudentOverview> {
  const enrolments = await repository.listEnrolmentsForStudent(studentId)
  const active = enrolments.find((enrolment) => enrolment.status === 'ACTIVE')
  if (!active) return { currentLesson: null, previousLesson: null, nextLesson: null }

  const lessons = await repository.listLessonsForCourse(active.courseId)
  if (lessons.length === 0) {
    return { currentLesson: null, previousLesson: null, nextLesson: null }
  }

  const progressRecords = await repository.listProgressForStudent(studentId)

  const withActivities = await Promise.all(
    lessons.map(async (lesson) => ({
      lesson,
      activities: await repository.listActivitiesForLesson(lesson.id),
    })),
  )

  const summarise = (index: number): LessonSummary | null => {
    const entry = withActivities[index]
    if (!entry) return null
    return {
      id: entry.lesson.id,
      title: entry.lesson.title,
      hasContent: entry.activities.length > 0,
    }
  }

  const teachable = withActivities.filter((entry) => entry.activities.length > 0)
  if (teachable.length === 0) {
    return { currentLesson: null, previousLesson: null, nextLesson: null }
  }

  // The current lesson is the first teachable one with unfinished activities;
  // if every one is finished, it is the last teachable lesson.
  const unfinished = teachable.find((entry) =>
    entry.activities.some(
      (activity) =>
        !progressRecords.some(
          (record) => record.activityId === activity.id && record.status === 'COMPLETED',
        ),
    ),
  )
  const chosen = unfinished ?? teachable[teachable.length - 1]!
  const currentIndex = withActivities.findIndex(
    (entry) => entry.lesson.id === chosen.lesson.id,
  )

  const currentLesson = await getLessonProgress(studentId, chosen.lesson.id)

  return {
    currentLesson,
    previousLesson: currentIndex > 0 ? summarise(currentIndex - 1) : null,
    nextLesson:
      currentIndex < withActivities.length - 1 ? summarise(currentIndex + 1) : null,
  }
}

/** Awards the small, effort-based achievements. Never comparative. */
export async function awardForActivity(
  studentId: string,
  activity: Activity,
  attempts: number,
): Promise<void> {
  await repository.awardAchievement(studentId, 'first-program')
  if (activity.kind === 'DEBUG') {
    await repository.awardAchievement(studentId, 'first-bug-fixed')
  }
  if (activity.kind === 'CREATE') {
    await repository.awardAchievement(studentId, 'own-design')
  }
  if (attempts >= 3) {
    await repository.awardAchievement(studentId, 'stuck-with-it')
  }
}
