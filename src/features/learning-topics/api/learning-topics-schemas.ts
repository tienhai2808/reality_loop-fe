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
export type LearningTopicSummary = z.infer<typeof learningTopicSummarySchema>
export type LearningTopicRule = z.infer<typeof learningTopicRuleSchema>
export type LearningTopicDetail = z.infer<typeof learningTopicDetailSchema>
export type LearningTopicItem = z.infer<typeof learningTopicItemSchema>
export type LearningTopicItemPage = z.infer<typeof learningTopicItemPageSchema>
