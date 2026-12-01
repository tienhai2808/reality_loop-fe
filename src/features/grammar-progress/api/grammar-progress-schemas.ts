import { z } from "zod"
import { catalogPageSchema } from "@/features/language-foundations/api/language-foundations-schemas"
import {
  writingProgressStatusSchema,
  writingProgressActionSchema,
  recordProgressRequestSchema,
} from "@/features/learning-progress/api/learning-progress-schemas"

export const grammarProgressStatusSchema = writingProgressStatusSchema
export const grammarProgressActionSchema = writingProgressActionSchema
export const grammarProgressRequestSchema = recordProgressRequestSchema
const timestamp = z.iso.datetime({ offset: true }).nullable()
const count = z.number().int().nonnegative()
export const grammarProgressSummarySchema = z.object({
  learningProfileId: z.string().min(1),
  targetLanguage: z.string().min(1),
  totalPoints: count,
  notStartedPoints: count,
  learningPoints: count,
  completedPoints: count,
  lastStudiedAt: timestamp,
  completionPercentage: z.number().min(0).max(100),
})
export const grammarPointProgressSchema = z
  .object({
    learningProfileId: z.string().min(1),
    grammarPointId: z.string().min(1),
    pointCode: z.string().min(1),
    sortOrder: z.number().int(),
    status: grammarProgressStatusSchema,
    version: count,
    lastStudiedAt: timestamp,
    completedAt: timestamp,
    createdAt: timestamp,
    updatedAt: timestamp,
  })
  .superRefine((progress, context) => {
    if (progress.status === "NotStarted") {
      if (
        progress.version !== 0 ||
        progress.lastStudiedAt !== null ||
        progress.completedAt !== null ||
        progress.createdAt !== null ||
        progress.updatedAt !== null
      )
        context.addIssue({
          code: "custom",
          message: "Invalid virtual progress record.",
        })
    } else if (
      progress.version === 0 ||
      progress.createdAt === null ||
      progress.updatedAt === null ||
      (progress.status === "Completed" && progress.completedAt === null) ||
      (progress.status === "Learning" && progress.completedAt !== null)
    ) {
      context.addIssue({
        code: "custom",
        message: "Invalid saved progress record.",
      })
    }
  })
export const grammarProgressPageSchema = catalogPageSchema(
  grammarPointProgressSchema
)
export type GrammarProgressStatus = z.infer<typeof grammarProgressStatusSchema>
export type GrammarProgressAction = z.infer<typeof grammarProgressActionSchema>
export type GrammarPointProgress = z.infer<typeof grammarPointProgressSchema>
export type GrammarProgressSummary = z.infer<
  typeof grammarProgressSummarySchema
>
export type GrammarProgressPage = z.infer<typeof grammarProgressPageSchema>
export type GrammarProgressRequest = z.infer<
  typeof grammarProgressRequestSchema
>
