import {
  getFoundationContent,
  catalogPageQuery,
} from "@/features/language-foundations/api/language-foundations-api"
import {
  coursePageSchema,
  courseDetailSchema,
  unitPageSchema,
  unitDetailSchema,
  lessonPageSchema,
  lessonDetailSchema,
  activityPageSchema,
  activitySchema,
  type CurriculumPath,
} from "./curriculum-schemas"

const courses = (language: string) =>
  `/${encodeURIComponent(language)}/learning-courses`
const course = (language: string, code: string) =>
  `${courses(language)}/${encodeURIComponent(code)}`
const unit = (language: string, courseCode: string, unitCode: string) =>
  `${course(language, courseCode)}/units/${encodeURIComponent(unitCode)}`
const lesson = (path: CurriculumPath) =>
  `${unit(path.languageCode, path.courseCode, path.unitCode)}/lessons/${encodeURIComponent(path.lessonCode)}`
const query = (locale: string) => new URLSearchParams({ locale })

export function listCourses(
  language: string,
  locale: string,
  after: string | null,
  signal: AbortSignal
) {
  return getFoundationContent(
    courses(language),
    catalogPageQuery(20, after, locale),
    coursePageSchema,
    signal
  )
}
export function getCourse(
  language: string,
  code: string,
  locale: string,
  signal: AbortSignal
) {
  return getFoundationContent(
    course(language, code),
    query(locale),
    courseDetailSchema.refine(
      (value) =>
        value.course.languageCode === language && value.course.code === code
    ),
    signal
  )
}
export function listUnits(
  language: string,
  code: string,
  locale: string,
  after: string | null,
  signal: AbortSignal
) {
  return getFoundationContent(
    `${course(language, code)}/units`,
    catalogPageQuery(20, after, locale),
    unitPageSchema,
    signal
  )
}
export function getUnit(
  language: string,
  courseCode: string,
  code: string,
  locale: string,
  signal: AbortSignal
) {
  return getFoundationContent(
    unit(language, courseCode, code),
    query(locale),
    unitDetailSchema.refine((value) => value.unit.code === code),
    signal
  )
}
export function listLessons(
  language: string,
  courseCode: string,
  unitCode: string,
  locale: string,
  after: string | null,
  signal: AbortSignal
) {
  return getFoundationContent(
    `${unit(language, courseCode, unitCode)}/lessons`,
    catalogPageQuery(20, after, locale),
    lessonPageSchema,
    signal
  )
}
export function getLesson(
  path: CurriculumPath,
  locale: string,
  signal: AbortSignal
) {
  return getFoundationContent(
    lesson(path),
    query(locale),
    lessonDetailSchema.refine((value) => value.lesson.code === path.lessonCode),
    signal
  )
}
export function listActivities(
  path: CurriculumPath,
  locale: string,
  after: string | null,
  signal: AbortSignal
) {
  return getFoundationContent(
    `${lesson(path)}/activities`,
    catalogPageQuery(20, after, locale),
    activityPageSchema,
    signal
  )
}
export function getActivity(
  path: CurriculumPath,
  activityCode: string,
  locale: string,
  signal: AbortSignal
) {
  return getFoundationContent(
    `${lesson(path)}/activities/${encodeURIComponent(activityCode)}`,
    query(locale),
    activitySchema.refine((value) => value.code === activityCode),
    signal
  )
}
