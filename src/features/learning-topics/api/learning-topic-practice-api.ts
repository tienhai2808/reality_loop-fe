import { requestPracticeContent } from "@/features/writing-system-practice/api/practice-api"
import {
  submitWritingPracticeAnswerRequestSchema,
  abandonWritingPracticeRequestSchema,
} from "@/features/writing-system-practice/api/practice-schemas"
import {
  topicPracticeDetailSchema,
  topicPracticeOptionsSchema,
  topicHistoryPageSchema,
  startTopicPracticeSchema,
  topicProgressSchema,
  topicProgressPageSchema,
  topicProgressSummarySchema,
  type StartLearningTopicPracticeRequest,
  type LearningTopicPracticeStatus,
} from "./learning-topic-practice-schemas"

const root = (profileId: string) => `/${encodeURIComponent(profileId)}`
const base = (profileId: string) => `${root(profileId)}/learning-topic-practice`
const sessionPath = (profileId: string, sessionId: string) =>
  `${base(profileId)}/sessions/${encodeURIComponent(sessionId)}`
const detail = (profileId: string, sessionId?: string) =>
  topicPracticeDetailSchema.refine(
    (value) =>
      value.session.learningProfileId === profileId &&
      (sessionId === undefined || value.session.id === sessionId)
  )
export function getTopicPracticeOptions(
  profileId: string,
  signal: AbortSignal
) {
  return requestPracticeContent(
    `${base(profileId)}/options`,
    topicPracticeOptionsSchema.refine(
      (value) => value.learningProfileId === profileId
    ),
    signal
  )
}
export function startTopicPractice(
  profileId: string,
  payload: StartLearningTopicPracticeRequest,
  signal: AbortSignal
) {
  return requestPracticeContent(
    `${base(profileId)}/sessions`,
    detail(profileId).refine(
      (value) =>
        value.session.requestId === payload.requestId &&
        value.session.questionCount === payload.questionCount
    ),
    signal,
    startTopicPracticeSchema.parse(payload)
  )
}
export function getTopicPractice(
  profileId: string,
  sessionId: string,
  signal: AbortSignal
) {
  return requestPracticeContent(
    sessionPath(profileId, sessionId),
    detail(profileId, sessionId),
    signal
  )
}
export function listTopicPractice(
  profileId: string,
  filters: { topicCode?: string; status?: LearningTopicPracticeStatus },
  before: string | null,
  signal: AbortSignal,
  pageSize = 20
) {
  const query = new URLSearchParams({ pageSize: String(pageSize) })
  if (before) query.set("before", before)
  if (filters.topicCode) query.set("topicCode", filters.topicCode)
  if (filters.status) query.set("status", filters.status)
  return requestPracticeContent(
    `${base(profileId)}/sessions?${query}`,
    topicHistoryPageSchema.refine((value) =>
      value.items.every((item) => item.learningProfileId === profileId)
    ),
    signal
  )
}
export function answerTopicPractice(
  profileId: string,
  sessionId: string,
  itemId: string,
  payload: { selectedOptionIndex: number; version: number },
  signal: AbortSignal
) {
  return requestPracticeContent(
    `${sessionPath(profileId, sessionId)}/items/${encodeURIComponent(itemId)}/answer`,
    detail(profileId, sessionId),
    signal,
    submitWritingPracticeAnswerRequestSchema.parse(payload)
  )
}
export function abandonTopicPractice(
  profileId: string,
  sessionId: string,
  payload: { version: number },
  signal: AbortSignal
) {
  return requestPracticeContent(
    `${sessionPath(profileId, sessionId)}/abandon`,
    detail(profileId, sessionId),
    signal,
    abandonWritingPracticeRequestSchema.parse(payload)
  )
}
export function getTopicProgressSummary(
  profileId: string,
  signal: AbortSignal
) {
  return requestPracticeContent(
    `${root(profileId)}/learning-topic-progress/summary`,
    topicProgressSummarySchema.refine(
      (value) => value.learningProfileId === profileId
    ),
    signal
  )
}
export function listTopicProgress(
  profileId: string,
  after: string | null,
  signal: AbortSignal
) {
  const query = new URLSearchParams({ pageSize: "20" })
  if (after) query.set("after", after)
  return requestPracticeContent(
    `${root(profileId)}/learning-topic-progress?${query}`,
    topicProgressPageSchema.refine((value) =>
      value.items.every((item) => item.learningProfileId === profileId)
    ),
    signal
  )
}
export function getTopicProgress(
  profileId: string,
  topicId: string,
  signal: AbortSignal
) {
  return requestPracticeContent(
    `${root(profileId)}/learning-topic-progress/${encodeURIComponent(topicId)}`,
    topicProgressSchema.refine(
      (value) =>
        value.learningProfileId === profileId &&
        value.learningTopicId === topicId
    ),
    signal
  )
}
