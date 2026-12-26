import { z } from "zod"
import { catalogPageSchema } from "@/features/language-foundations/api/language-foundations-schemas"
import {
  writingPracticeSessionSchema,
  writingPracticeStatusSchema,
} from "@/features/writing-system-practice/api/practice-schemas"
import {
  topicProgressSchema,
  topicProgressSummarySchema,
} from "@/features/learning-topics/api/learning-topic-practice-schemas"
import { readingPassageSummarySchema } from "./reading-schemas"

const id = z.string().min(1)
const count = z.number().int().nonnegative()
const version = z.number().int().positive()
const timestamp = z.iso.datetime({ offset: true }).nullable()
export const readingPracticeStatusSchema = writingPracticeStatusSchema
export const readingPracticePassageSchema = readingPassageSummarySchema
  .omit({ languageCode: true, updatedAt: true, canPractice: true })
  .extend({ canStart: z.boolean() })
export const readingPracticeOptionsSchema = z.object({
  learningProfileId: id,
  languageId: id,
  languageCode: z.string(),
  explanationLanguage: z.string(),
  minQuestionCount: version,
  maxQuestionCount: version,
  defaultQuestionCount: version,
  passages: z.array(readingPracticePassageSchema),
  nextCursor: z.string().nullable(),
})
export const startReadingPracticeSchema = z.strictObject({
  requestId: z.uuid(),
  passageCode: z.string().min(1).max(64),
  passageVersion: version,
  questionCount: z.number().int().min(1).max(100).optional(),
})
export const readingSessionSummarySchema = writingPracticeSessionSchema
  .omit({ writingSystemId: true })
  .extend({
    requestId: z.uuid(),
    readingPassageId: id,
    passageCode: z.string(),
    nativeTitle: z.string(),
    title: z.string(),
    languageId: id,
    targetLanguage: z.string(),
    explanationLanguage: z.string(),
    passageVersion: version,
    questionCount: z.number().int().min(1).max(100),
    progressRecordedAt: timestamp,
  })
export const readingSessionItemSchema = z
  .object({
    id,
    readingQuestionId: id,
    questionCode: z.string(),
    position: count,
    prompt: z.string(),
    options: z.array(z.string()).min(2).max(4),
    translationLocale: z.string(),
    questionVersion: version,
    translationVersion: version,
    selectedOptionIndex: count.nullable(),
    correctOptionIndex: count.nullable(),
    isCorrect: z.boolean().nullable(),
    explanation: z.string().nullable(),
    answeredAt: timestamp,
  })
  .superRefine((item, context) => {
    const feedback = [
      item.selectedOptionIndex,
      item.correctOptionIndex,
      item.isCorrect,
      item.explanation,
    ]
    if (
      item.answeredAt === null
        ? feedback.some((value) => value !== null)
        : feedback.some((value) => value === null)
    )
      context.addIssue({
        code: "custom",
        message: "Invalid saved reading answer.",
      })
    if (
      [item.selectedOptionIndex, item.correctOptionIndex].some(
        (value) => value !== null && value >= item.options.length
      )
    )
      context.addIssue({
        code: "custom",
        message: "Invalid reading option index.",
      })
  })
export const readingSessionDetailSchema = z
  .object({
    session: readingSessionSummarySchema,
    body: z.string(),
    translatedBody: z.string().nullable(),
    notes: z.string().nullable(),
    translationLocale: z.string().nullable(),
    translationVersion: version.nullable(),
    items: z.array(readingSessionItemSchema),
  })
  .refine(
    (detail) =>
      detail.items.length === detail.session.questionCount &&
      new Set(detail.items.map((item) => item.id)).size ===
        detail.items.length &&
      new Set(detail.items.map((item) => item.position)).size ===
        detail.items.length
  )
export const readingSessionPageSchema = catalogPageSchema(
  readingSessionSummarySchema
)
export const answerReadingPracticeSchema = z.strictObject({
  selectedOptionIndex: z.number().int().min(0).max(3),
  version,
})
export const abandonReadingPracticeSchema = z.strictObject({ version })
export const readingPassageProgressSchema = topicProgressSchema
  .omit({ learningTopicId: true, topicCode: true })
  .extend({
    readingPassageId: id,
    passageCode: z.string(),
    availableQuestionCount: count,
  })
export const readingProgressPageSchema = catalogPageSchema(
  readingPassageProgressSchema
)
export const readingProgressSummarySchema = topicProgressSummarySchema
  .omit({ totalTopicCount: true, practicedTopicCount: true })
  .extend({ totalPassageCount: count, practicedPassageCount: count })
export type ReadingPracticeOptions = z.infer<
  typeof readingPracticeOptionsSchema
>
export type ReadingPracticePassage = z.infer<
  typeof readingPracticePassageSchema
>
export type StartReadingPracticeRequest = z.infer<
  typeof startReadingPracticeSchema
>
export type ReadingPracticeStatus = z.infer<typeof readingPracticeStatusSchema>
export type ReadingPracticeSessionSummary = z.infer<
  typeof readingSessionSummarySchema
>
export type ReadingPracticeSessionItem = z.infer<
  typeof readingSessionItemSchema
>
export type ReadingPracticeSessionDetail = z.infer<
  typeof readingSessionDetailSchema
>
export type ReadingPassageProgress = z.infer<
  typeof readingPassageProgressSchema
>
export type ReadingProgressSummary = z.infer<
  typeof readingProgressSummarySchema
>
