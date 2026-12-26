import { z } from "zod"
import { catalogPageSchema } from "@/features/language-foundations/api/language-foundations-schemas"

const id = z.string().min(1)
const count = z.number().int().nonnegative()
const version = z.number().int().positive()
export const curriculumCodeSchema = z.string().regex(/^[a-z][a-z0-9-]{0,63}$/)
export const curriculumNodeSchema = z.object({
  id,
  code: curriculumCodeSchema,
  nativeTitle: z.string(),
  title: z.string(),
  translationLocale: z.string().nullable(),
  isTranslationFallback: z.boolean(),
  translationVersion: version.nullable(),
  sortOrder: count,
  version,
  updatedAt: z.iso.datetime({ offset: true }),
})
export const courseSchema = curriculumNodeSchema.extend({
  languageCode: z.string(),
  unitCount: count,
})
export const unitSchema = curriculumNodeSchema.extend({
  learningCourseId: id,
  lessonCount: count,
})
export const lessonSchema = curriculumNodeSchema.extend({
  learningUnitId: id,
  activityCount: count,
})
export const courseDetailSchema = z.object({
  course: courseSchema,
  nativeDescription: z.string(),
  description: z.string(),
})
export const unitDetailSchema = z.object({
  unit: unitSchema,
  nativeDescription: z.string(),
  description: z.string(),
})
export const lessonDetailSchema = z.object({
  lesson: lessonSchema,
  nativeObjective: z.string(),
  objective: z.string(),
})
export const activityKindSchema = z.enum([
  "WritingSystemStudy",
  "WritingSystemPractice",
  "HandwritingPractice",
  "PronunciationStudy",
  "VocabularyStudy",
  "GrammarStudy",
  "GrammarPractice",
  "LearningTopicStudy",
  "LearningTopicPractice",
  "ListeningPractice",
  "ReadingStudy",
  "ReadingPractice",
])
export const activitySchema = z.object({
  id,
  learningLessonId: id,
  code: curriculumCodeSchema,
  // Preserve future kinds for an explicit unsupported row, without dispatching them.
  kind: z.string().min(1),
  sortOrder: count,
  version,
  updatedAt: z.iso.datetime({ offset: true }),
  bindings: z.object({
    writingSystemId: id.nullable(),
    writingSystemItemId: id.nullable(),
    pronunciationRuleId: id.nullable(),
    vocabularyEntryId: id.nullable(),
    vocabularySenseId: id.nullable(),
    grammarPointId: id.nullable(),
    learningTopicId: id.nullable(),
    readingPassageId: id.nullable(),
  }),
  source: z
    .object({
      code: curriculumCodeSchema,
      relatedCode: curriculumCodeSchema.nullable(),
      nativeTitle: z.string(),
      title: z.string(),
      translationLocale: z.string().nullable(),
      isTranslationFallback: z.boolean(),
      version,
      relatedVersion: version.nullable(),
      templateId: id.nullable(),
      templateRevision: version.nullable(),
      templateVersion: version.nullable(),
    })
    .nullable(),
  isAvailable: z.boolean(),
  unavailableReason: z
    .enum(["SourceUnavailable", "InsufficientQuestions", "MissingTemplate"])
    .nullable(),
  availableQuestionCount: count.nullable(),
  minQuestionCount: version.nullable(),
  maxQuestionCount: version.nullable(),
  defaultQuestionCount: version.nullable(),
})
export const coursePageSchema = catalogPageSchema(courseSchema)
export const unitPageSchema = catalogPageSchema(unitSchema)
export const lessonPageSchema = catalogPageSchema(lessonSchema)
export const activityPageSchema = catalogPageSchema(activitySchema)
export type CurriculumNode = z.infer<typeof curriculumNodeSchema>
export type LearningActivityKind = z.infer<typeof activityKindSchema>
export type LearningLessonActivity = z.infer<typeof activitySchema>
export type CourseDetail = z.infer<typeof courseDetailSchema>
export type UnitDetail = z.infer<typeof unitDetailSchema>
export type LessonDetail = z.infer<typeof lessonDetailSchema>
export type CurriculumPath = {
  languageCode: string
  courseCode: string
  unitCode: string
  lessonCode: string
}
