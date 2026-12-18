import { z } from "zod"
import { catalogPageSchema } from "@/features/language-foundations/api/language-foundations-schemas"
import {
  writingPracticeSessionSchema,
  writingPracticeStatusSchema,
} from "@/features/writing-system-practice/api/practice-schemas"

const id = z.string().min(1)
const count = z.number().int().nonnegative()
const version = z.number().int().positive()
const timestamp = z.iso.datetime({ offset: true }).nullable()
const statistics = {
  completedSessionCount: count,
  answeredQuestionCount: count,
  correctAnswerCount: count,
  incorrectAnswerCount: count,
  accuracyPercentage: z.number().min(0).max(100).nullable(),
  lastPracticedAt: timestamp,
}
export const topicPracticeStatusSchema = writingPracticeStatusSchema
export const topicPracticeOptionsSchema = z.object({
  learningProfileId: id,
  languageId: id,
  languageCode: z.string(),
  explanationLanguage: z.string(),
  minQuestionCount: version,
  maxQuestionCount: version,
  defaultQuestionCount: version,
  topics: z.array(
    z.object({
      id,
      code: z.string(),
      name: z.string(),
      translationLocale: z.string().nullable(),
      isTranslationFallback: z.boolean(),
      availableQuestionCount: count,
      sortOrder: z.number().int(),
    })
  ),
})
export const topicSessionSummarySchema = writingPracticeSessionSchema
  .omit({ writingSystemId: true })
  .extend({
    requestId: z.uuid(),
    learningTopicId: id,
    languageId: id,
    targetLanguage: z.string(),
    explanationLanguage: z.string(),
    topicVersion: version,
    questionCount: z.number().int().min(5).max(10),
    progressRecordedAt: timestamp,
  })
export const topicSessionItemSchema = z
  .object({
    id,
    learningTopicItemId: id,
    vocabularyEntryId: id,
    position: count,
    displayText: z.string(),
    options: z.array(z.string()).min(2).max(4),
    selectedOptionIndex: count.nullable(),
    correctOptionIndex: count.nullable(),
    isCorrect: z.boolean().nullable(),
    term: z.string().nullable(),
    expectedAnswer: z.string().nullable(),
    acceptedAnswers: z.array(z.string()).nullable(),
    answeredAt: timestamp,
  })
  .superRefine((item, context) => {
    const feedback = [
      item.selectedOptionIndex,
      item.correctOptionIndex,
      item.isCorrect,
      item.term,
      item.expectedAnswer,
      item.acceptedAnswers,
    ]
    if (
      item.answeredAt === null
        ? feedback.some((value) => value !== null)
        : feedback.some((value) => value === null)
    )
      context.addIssue({ code: "custom", message: "Invalid answer snapshot." })
    if (
      [item.selectedOptionIndex, item.correctOptionIndex].some(
        (index) => index !== null && index >= item.options.length
      )
    )
      context.addIssue({ code: "custom", message: "Invalid answer index." })
  })
export const topicPracticeDetailSchema = z
  .object({
    session: topicSessionSummarySchema,
    items: z.array(topicSessionItemSchema),
  })
  .refine(
    (value) =>
      value.items.length === value.session.questionCount &&
      new Set(value.items.map((item) => item.id)).size === value.items.length &&
      new Set(value.items.map((item) => item.position)).size ===
        value.items.length
  )
export const topicHistoryPageSchema = catalogPageSchema(
  topicSessionSummarySchema
)
export const startTopicPracticeSchema = z.object({
  requestId: z.uuid(),
  topicCode: z.string().min(1).max(64),
  questionCount: z.number().int().min(5).max(10),
})
export const topicProgressSchema = z.object({
  learningProfileId: id,
  learningTopicId: id,
  topicCode: z.string(),
  sortOrder: z.number().int(),
  isAvailable: z.boolean(),
  ...statistics,
  version: count,
  createdAt: timestamp,
  updatedAt: timestamp,
})
export const topicProgressPageSchema = catalogPageSchema(topicProgressSchema)
export const topicProgressSummarySchema = z.object({
  learningProfileId: id,
  targetLanguage: z.string(),
  totalTopicCount: count,
  practicedTopicCount: count,
  ...statistics,
})
export type LearningTopicPracticeDetail = z.infer<
  typeof topicPracticeDetailSchema
>
export type LearningTopicPracticeItem = z.infer<typeof topicSessionItemSchema>
export type LearningTopicPracticeSessionSummary = z.infer<
  typeof topicSessionSummarySchema
>
export type LearningTopicPracticeOptions = z.infer<
  typeof topicPracticeOptionsSchema
>
export type StartLearningTopicPracticeRequest = z.infer<
  typeof startTopicPracticeSchema
>
export type LearningTopicPracticeStatus = z.infer<
  typeof topicPracticeStatusSchema
>
export type LearningTopicProgress = z.infer<typeof topicProgressSchema>
export type LearningTopicProgressSummary = z.infer<
  typeof topicProgressSummarySchema
>
