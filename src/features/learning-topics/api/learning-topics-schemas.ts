import { z } from "zod"
import { catalogPageSchema } from "@/features/language-foundations/api/language-foundations-schemas"

const id = z.string().min(1)
const version = z.number().int().positive()
const translation = {
  translationLocale: z.string().nullable(),
  isTranslationFallback: z.boolean(),
}
export const learningTopicSummarySchema = z.object({
  id,
  languageCode: z.string(),
  code: z.string().min(1),
  name: z.string(),
  ...translation,
  sortOrder: z.number().int(),
  version,
})
export const learningTopicRuleSchema = z.object({
  id,
  code: z.string(),
  name: z.string(),
  explanation: z.string().nullable(),
  usageNote: z.string().nullable(),
  ...translation,
  sortOrder: z.number().int(),
  version,
})
export const learningTopicDetailSchema = z.object({
  topic: learningTopicSummarySchema,
  introduction: z.string().nullable(),
  rules: z.array(learningTopicRuleSchema),
})
export const learningTopicItemSchema = z.object({
  id,
  vocabularyEntryId: id,
  displayText: z.string(),
  term: z.string(),
  reading: z.string(),
  audioUrl: z.string().nullable(),
  alternativeReadings: z.array(z.string()),
  sortOrder: z.number().int(),
  version,
  vocabularyVersion: version,
})
export const learningTopicItemPageSchema = catalogPageSchema(
  learningTopicItemSchema
)
export const topicQuestionSchema = z.object({
  itemId: id,
  displayText: z.string(),
  options: z.array(z.string()).min(2).max(4),
  version,
  vocabularyVersion: version,
})
export const topicPracticeResponseSchema = z
  .object({ items: z.array(topicQuestionSchema).min(5).max(10) })
  .refine(
    (value) =>
      new Set(value.items.map((item) => item.itemId)).size ===
      value.items.length
  )
export const topicPracticeRequestSchema = z.object({
  questionCount: z.number().int().min(5).max(10),
})
export const topicAnswerSchema = z.object({
  itemId: id,
  answer: z.string().min(1).max(200),
  version,
  vocabularyVersion: version,
})
export const topicPracticeCheckRequestSchema = z
  .object({ answers: z.array(topicAnswerSchema).min(5).max(10) })
  .refine(
    (value) =>
      new Set(value.answers.map((answer) => answer.itemId)).size ===
      value.answers.length
  )
export const topicAnswerResultSchema = z.object({
  itemId: id,
  displayText: z.string(),
  submittedAnswer: z.string(),
  isCorrect: z.boolean(),
  expectedAnswer: z.string(),
  alternativeReadings: z.array(z.string()),
  term: z.string(),
})
export const topicPracticeCheckResponseSchema = z
  .object({
    items: z.array(topicAnswerResultSchema).min(5).max(10),
    questionCount: z.number().int().min(5).max(10),
    correctCount: z.number().int().nonnegative(),
    accuracyPercentage: z.number().min(0).max(100),
  })
  .refine(
    (value) =>
      value.items.length === value.questionCount &&
      new Set(value.items.map((item) => item.itemId)).size ===
        value.items.length &&
      value.correctCount <= value.questionCount
  )

export type LearningTopicSummary = z.infer<typeof learningTopicSummarySchema>
export type LearningTopicRule = z.infer<typeof learningTopicRuleSchema>
export type LearningTopicDetail = z.infer<typeof learningTopicDetailSchema>
export type LearningTopicItem = z.infer<typeof learningTopicItemSchema>
export type LearningTopicItemPage = z.infer<typeof learningTopicItemPageSchema>
export type TopicQuestion = z.infer<typeof topicQuestionSchema>
export type TopicPracticeResponse = z.infer<typeof topicPracticeResponseSchema>
export type TopicPracticeRequest = z.infer<typeof topicPracticeRequestSchema>
export type TopicAnswer = z.infer<typeof topicAnswerSchema>
export type TopicPracticeCheckRequest = z.infer<
  typeof topicPracticeCheckRequestSchema
>
export type TopicAnswerResult = z.infer<typeof topicAnswerResultSchema>
export type TopicPracticeCheckResponse = z.infer<
  typeof topicPracticeCheckResponseSchema
>
