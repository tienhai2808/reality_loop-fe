import { requestLearningProgress } from "@/features/learning-progress/api/learning-progress-api"
import { catalogPageQuery } from "@/features/language-foundations/api/language-foundations-api"
import {
  grammarPointProgressSchema,
  grammarProgressPageSchema,
  grammarProgressSummarySchema,
  type GrammarProgressStatus,
  type GrammarProgressRequest,
} from "./grammar-progress-schemas"

const base = (profileId: string) => `/${encodeURIComponent(profileId)}`
const pointPath = (profileId: string, pointId: string) =>
  `${base(profileId)}/grammar-points/${encodeURIComponent(pointId)}/progress`
const pointSchema = (profileId: string, pointId: string) =>
  grammarPointProgressSchema.refine(
    (value) =>
      value.learningProfileId === profileId && value.grammarPointId === pointId
  )
export function getGrammarProgressSummary(
  profileId: string,
  signal: AbortSignal
) {
  return requestLearningProgress(
    `${base(profileId)}/grammar-progress`,
    grammarProgressSummarySchema.refine(
      (value) => value.learningProfileId === profileId
    ),
    signal
  )
}
export function listGrammarProgress(
  profileId: string,
  status: GrammarProgressStatus | undefined,
  after: string | null,
  signal: AbortSignal
) {
  const query = catalogPageQuery(100, after)
  if (status) query.set("status", status)
  return requestLearningProgress(
    `${base(profileId)}/grammar-points/progress?${query}`,
    grammarProgressPageSchema.refine((page) =>
      page.items.every((value) => value.learningProfileId === profileId)
    ),
    signal
  )
}
export function getGrammarPointProgress(
  profileId: string,
  pointId: string,
  signal: AbortSignal
) {
  return requestLearningProgress(
    pointPath(profileId, pointId),
    pointSchema(profileId, pointId),
    signal
  )
}
export function recordGrammarPointProgress(
  profileId: string,
  pointId: string,
  body: GrammarProgressRequest,
  signal: AbortSignal
) {
  return requestLearningProgress(
    pointPath(profileId, pointId),
    pointSchema(profileId, pointId),
    signal,
    body
  )
}
