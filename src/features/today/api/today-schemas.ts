import { readingProgressSummarySchema } from "@/features/reading/api/reading-practice-schemas"
import { z } from "zod"
import { learningProfileSchema } from "@/features/learning-profile/api/learning-profile-schemas"
import { vocabularyLearningSummarySchema } from "@/features/vocabulary-learning/api/vocabulary-learning-schemas"
import { topicProgressSummarySchema } from "@/features/learning-topics/api/learning-topic-practice-schemas"
import { writingSystemProgressSummarySchema } from "@/features/learning-progress/api/learning-progress-schemas"

const count = z.number().int().nonnegative()
const timestamp = z.iso.datetime({ offset: true })
export const todayContinueLimitSchema = z.number().int().min(1).max(20)
export const todayPracticeKindSchema = z.enum([
  "WritingSystem",
  "Grammar",
  "LearningTopic",
  "Listening",
  "Reading",
])
export const todayContinueCardSchema = z.object({
  kind: todayPracticeKindSchema,
  id: z.string().min(1),
  scopeId: z.string().nullable(),
  scopeCode: z.string().nullable(),
  scopeName: z.string().nullable(),
  questionCount: z.number().int().positive(),
  answeredCount: count,
  unansweredCount: count,
  version: z.number().int().positive(),
  createdAt: timestamp,
  updatedAt: timestamp,
})
export const todayCatalogProgressSchema = z.object({
  total: count,
  learning: count,
  completed: count,
  notStarted: count,
  lastStudiedAt: writingSystemProgressSummarySchema.shape.lastStudiedAt,
  completionPercentage:
    writingSystemProgressSummarySchema.shape.completionPercentage,
})
export const todayPracticeProgressSchema = topicProgressSummarySchema
export const todayVocabularyReviewSchema = vocabularyLearningSummarySchema
export const todayOverviewSchema = z.object({
  profile: learningProfileSchema,
  isLanguageEnabled: z.boolean(),
  asOf: timestamp,
  vocabularyReview: todayVocabularyReviewSchema,
  progress: z.object({
    writingSystems: todayCatalogProgressSchema,
    grammar: todayCatalogProgressSchema,
    learningTopics: todayPracticeProgressSchema,
    listening: todayPracticeProgressSchema,
    reading: readingProgressSummarySchema,
  }),
  continueLearning: z.array(todayContinueCardSchema),
  hasMoreContinueLearning: z.boolean(),
})
export type TodayPracticeKind = z.infer<typeof todayPracticeKindSchema>
export type TodayContinueCard = z.infer<typeof todayContinueCardSchema>
export type TodayCatalogProgress = z.infer<typeof todayCatalogProgressSchema>
export type TodayPracticeProgress = z.infer<typeof todayPracticeProgressSchema>
export type TodayVocabularyReview = z.infer<typeof todayVocabularyReviewSchema>
export type TodayOverview = z.infer<typeof todayOverviewSchema>
