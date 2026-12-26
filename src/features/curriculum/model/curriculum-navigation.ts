import { z } from "zod"
import {
  curriculumCodeSchema,
  activityKindSchema,
  type LearningLessonActivity,
} from "../api/curriculum-schemas"

export const coursesHref = "/learn/courses"
export const courseHref = (course: string) =>
  `${coursesHref}/${encodeURIComponent(course)}`
export const unitHref = (course: string, unit: string) =>
  `${courseHref(course)}/units/${encodeURIComponent(unit)}`
export const lessonHref = (course: string, unit: string, lesson: string) =>
  `${unitHref(course, unit)}/lessons/${encodeURIComponent(lesson)}`
export const curriculumContextSchema = z.object({
  profileId: z.string().min(1),
  languageCode: z.string().min(1).max(35),
  courseCode: curriculumCodeSchema,
  unitCode: curriculumCodeSchema,
  lessonCode: curriculumCodeSchema,
  lessonId: z.string().min(1),
  activityCode: curriculumCodeSchema,
  activityId: z.string().min(1),
})
export type CurriculumNavigationContext = z.infer<
  typeof curriculumContextSchema
>
export function readCurriculumContext(
  raw: string | null
): CurriculumNavigationContext | null {
  if (!raw || raw.length > 2000) return null
  try {
    const parsed = curriculumContextSchema.safeParse(JSON.parse(raw))
    return parsed.success ? parsed.data : null
  } catch {
    return null
  }
}
export function withCurriculumContext(
  href: string,
  context: CurriculumNavigationContext | null
) {
  if (!context) return href
  const [pathname, query] = href.split("?")
  const search = new URLSearchParams(query)
  search.set("curriculum", JSON.stringify(context))
  return `${pathname}?${search}`
}
export function activityQuestionPolicy(
  activity: LearningLessonActivity | null
) {
  if (!activity) return null
  const {
    availableQuestionCount: available,
    minQuestionCount: min,
    maxQuestionCount,
    defaultQuestionCount,
  } = activity
  if (
    available === null ||
    min === null ||
    maxQuestionCount === null ||
    defaultQuestionCount === null
  )
    return null
  const max = Math.min(available, maxQuestionCount)
  if (max < min || defaultQuestionCount < min) return null
  return { min, max, defaultCount: Math.min(defaultQuestionCount, max) }
}
export function activitySourceHref(
  activity: LearningLessonActivity
): string | null {
  const parsed = activityKindSchema.safeParse(activity.kind)
  const source = activity.source
  if (!parsed.success || !activity.isAvailable || !source) return null
  const bindings = activity.bindings
  const code = encodeURIComponent(source.code)
  switch (parsed.data) {
    case "WritingSystemStudy":
      return bindings.writingSystemId
        ? `/learn/writing-systems?${new URLSearchParams({ system: source.code })}`
        : null
    case "WritingSystemPractice":
      return bindings.writingSystemId && activityQuestionPolicy(activity)
        ? `/learn/writing-systems?${new URLSearchParams({ system: source.code, practice: "1" })}`
        : null
    case "HandwritingPractice":
      return bindings.writingSystemId &&
        bindings.writingSystemItemId &&
        source.relatedCode &&
        source.templateId &&
        source.templateRevision &&
        source.templateVersion
        ? `/learn/writing-systems?${new URLSearchParams({ system: source.code, character: source.relatedCode, mode: "write", template: source.templateId })}`
        : null
    case "PronunciationStudy":
      return bindings.pronunciationRuleId
        ? `/learn/pronunciation?${new URLSearchParams({ rule: source.code })}`
        : null
    case "VocabularyStudy":
      return bindings.vocabularyEntryId &&
        bindings.vocabularySenseId &&
        source.relatedCode
        ? `/learn/vocabulary?${new URLSearchParams({ entry: source.code, sense: bindings.vocabularySenseId })}`
        : null
    case "GrammarStudy":
      return bindings.grammarPointId
        ? `/learn/grammar?${new URLSearchParams({ point: source.code })}`
        : null
    case "GrammarPractice":
      return bindings.grammarPointId && activityQuestionPolicy(activity)
        ? `/learn/grammar/practice?${new URLSearchParams({ point: source.code })}`
        : null
    case "LearningTopicStudy":
      return bindings.learningTopicId ? `/learn/topics/${code}` : null
    case "LearningTopicPractice":
      return bindings.learningTopicId && activityQuestionPolicy(activity)
        ? `/learn/topics/${code}/practice`
        : null
    case "ListeningPractice":
      return bindings.learningTopicId && activityQuestionPolicy(activity)
        ? `/learn/topics/${code}/listening`
        : null
    case "ReadingStudy":
    case "ReadingPractice":
      return bindings.readingPassageId &&
        (parsed.data !== "ReadingPractice" || activityQuestionPolicy(activity))
        ? `/learn/reading/${code}`
        : null
  }
}
