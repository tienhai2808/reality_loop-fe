import { z } from "zod"
import { catalogPageSchema } from "@/features/language-foundations/api/language-foundations-schemas"
import {
  topicPracticeOptionsSchema,
  topicSessionSummarySchema,
  topicProgressSchema,
  topicProgressSummarySchema,
  startTopicPracticeSchema,
  topicPracticeStatusSchema,
} from "@/features/learning-topics/api/learning-topic-practice-schemas"

export const listeningPracticeStatusSchema = topicPracticeStatusSchema
export const listeningSessionSummarySchema = topicSessionSummarySchema
export const startListeningPracticeSchema = startTopicPracticeSchema
export const listeningPracticeOptionsSchema = topicPracticeOptionsSchema.extend(
  {
    topics: z.array(
      topicPracticeOptionsSchema.shape.topics.element.extend({
        canStart: z.boolean(),
      })
    ),
  }
)
export const listeningItemSchema = z
  .object({
    id: z.string().min(1),
    learningTopicItemId: z.string().min(1),
    vocabularyEntryId: z.string().min(1),
    position: z.number().int().nonnegative(),
    audioUrl: z.string().min(1),
    options: z.array(z.string()).min(2).max(4),
    selectedOptionIndex: z.number().int().nonnegative().nullable(),
    correctOptionIndex: z.number().int().nonnegative().nullable(),
    isCorrect: z.boolean().nullable(),
    displayText: z.string().nullable(),
    term: z.string().nullable(),
    reading: z.string().nullable(),
    answeredAt: z.iso.datetime({ offset: true }).nullable(),
  })
  .superRefine((item, context) => {
    const feedback = [
      item.selectedOptionIndex,
      item.correctOptionIndex,
      item.isCorrect,
      item.displayText,
      item.term,
    ]
    if (
      item.answeredAt === null
        ? feedback.some((value) => value !== null) || item.reading !== null
        : feedback.some((value) => value === null)
    )
      context.addIssue({
        code: "custom",
        message: "Invalid listening answer snapshot.",
      })
    if (
      [item.selectedOptionIndex, item.correctOptionIndex].some(
        (index) => index !== null && index >= item.options.length
      )
    )
      context.addIssue({
        code: "custom",
        message: "Invalid listening option index.",
      })
  })
export const listeningPracticeDetailSchema = z
  .object({
    session: listeningSessionSummarySchema,
    items: z.array(listeningItemSchema),
  })
  .refine(
    (value) =>
      value.items.length === value.session.questionCount &&
      new Set(value.items.map((item) => item.id)).size === value.items.length &&
      new Set(value.items.map((item) => item.position)).size ===
        value.items.length
  )
export const listeningHistoryPageSchema = catalogPageSchema(
  listeningSessionSummarySchema
)
export const listeningProgressSchema = topicProgressSchema.extend({
  availableQuestionCount: z.number().int().nonnegative(),
})
export const listeningProgressPageSchema = catalogPageSchema(
  listeningProgressSchema
)
export const listeningProgressSummarySchema = topicProgressSummarySchema

export type ListeningPracticeOptions = z.infer<
  typeof listeningPracticeOptionsSchema
>
export type ListeningTopicOption = ListeningPracticeOptions["topics"][number]
export type ListeningPracticeStatus = z.infer<
  typeof listeningPracticeStatusSchema
>
export type ListeningPracticeSessionSummary = z.infer<
  typeof listeningSessionSummarySchema
>
export type ListeningPracticeItem = z.infer<typeof listeningItemSchema>
export type ListeningPracticeDetail = z.infer<
  typeof listeningPracticeDetailSchema
>
export type ListeningPracticeHistoryPage = z.infer<
  typeof listeningHistoryPageSchema
>
export type StartListeningPracticeRequest = z.infer<
  typeof startListeningPracticeSchema
>
export type ListeningTopicProgress = z.infer<typeof listeningProgressSchema>
export type ListeningTopicProgressPage = z.infer<
  typeof listeningProgressPageSchema
>
export type ListeningTopicProgressSummary = z.infer<
  typeof listeningProgressSummarySchema
>
