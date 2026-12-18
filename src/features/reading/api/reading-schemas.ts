import { z } from "zod"
import { catalogPageSchema } from "@/features/language-foundations/api/language-foundations-schemas"

const id = z.string().min(1)
const version = z.number().int().positive()
const count = z.number().int().nonnegative()
const optionIndex = z.number().int().min(0).max(3)
export const readingPassageSummarySchema = z.object({
  id,
  languageCode: z.string(),
  code: z.string(),
  nativeTitle: z.string(),
  title: z.string(),
  translationLocale: z.string().nullable(),
  isTranslationFallback: z.boolean(),
  availableQuestionCount: count,
  canPractice: z.boolean(),
  sortOrder: count,
  version,
  updatedAt: z.iso.datetime({ offset: true }),
})
export const readingPassagePageSchema = catalogPageSchema(
  readingPassageSummarySchema
)
export const readingPassageDetailSchema = z.object({
  passage: readingPassageSummarySchema,
  body: z.string(),
  translatedBody: z.string().nullable(),
  notes: z.string().nullable(),
  translationVersion: version.nullable(),
})
export const readingQuestionSchema = z.object({
  id,
  code: z.string(),
  prompt: z.string(),
  options: z.array(z.string()).min(2).max(4),
  translationLocale: z.string(),
  isTranslationFallback: z.boolean(),
  sortOrder: count,
  version,
  translationVersion: version,
})
export const readingQuestionPageSchema = z.object({
  passageId: id,
  passageVersion: version,
  requestedLocale: z.string(),
  items: z.array(readingQuestionSchema),
  nextCursor: z.string().nullable(),
})
export const readingCheckAnswerSchema = z.strictObject({
  questionId: id,
  selectedOptionIndex: optionIndex,
  version,
  translationLocale: z.string(),
  translationVersion: version,
})
export const readingCheckRequestSchema = z
  .strictObject({
    passageVersion: version,
    locale: z.string(),
    answers: z.array(readingCheckAnswerSchema).min(1).max(100),
  })
  .refine(
    (value) =>
      new Set(value.answers.map((answer) => answer.questionId)).size ===
      value.answers.length
  )
export const readingResultItemSchema = z.object({
  questionId: id,
  code: z.string(),
  selectedOptionIndex: optionIndex,
  correctOptionIndex: optionIndex,
  isCorrect: z.boolean(),
  selectedAnswer: z.string(),
  correctAnswer: z.string(),
  explanation: z.string(),
  translationLocale: z.string(),
  version,
  translationVersion: version,
})
export const readingResultSchema = z.object({
  passageId: id,
  passageVersion: version,
  requestedLocale: z.string(),
  items: z.array(readingResultItemSchema),
  questionCount: version,
  correctCount: count,
  incorrectCount: count,
  accuracyPercentage: z.number().min(0).max(100),
})
export type ReadingPassageSummary = z.infer<typeof readingPassageSummarySchema>
export type ReadingPassageDetail = z.infer<typeof readingPassageDetailSchema>
export type ReadingQuestion = z.infer<typeof readingQuestionSchema>
export type ReadingQuestionPage = z.infer<typeof readingQuestionPageSchema>
export type ReadingCheckRequest = z.infer<typeof readingCheckRequestSchema>
export type ReadingResult = z.infer<typeof readingResultSchema>
export type ReadingResultItem = z.infer<typeof readingResultItemSchema>
