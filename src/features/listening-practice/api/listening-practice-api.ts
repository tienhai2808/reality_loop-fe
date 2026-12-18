import { requestPracticeContent } from "@/features/writing-system-practice/api/practice-api"
import {
  submitWritingPracticeAnswerRequestSchema,
  abandonWritingPracticeRequestSchema,
} from "@/features/writing-system-practice/api/practice-schemas"
import {
  listeningPracticeDetailSchema,
  listeningPracticeOptionsSchema,
  listeningHistoryPageSchema,
  startListeningPracticeSchema,
  listeningProgressSchema,
  listeningProgressPageSchema,
  listeningProgressSummarySchema,
  type StartListeningPracticeRequest,
  type ListeningPracticeStatus,
} from "./listening-practice-schemas"

const root = (profileId: string) => `/${encodeURIComponent(profileId)}`
const base = (profileId: string) => `${root(profileId)}/listening-practice`
const sessionPath = (profileId: string, sessionId: string) =>
  `${base(profileId)}/sessions/${encodeURIComponent(sessionId)}`
const detail = (profileId: string, sessionId?: string) =>
  listeningPracticeDetailSchema.refine(
    (value) =>
      value.session.learningProfileId === profileId &&
      (sessionId === undefined || value.session.id === sessionId)
  )
export function getListeningPracticeOptions(
  profileId: string,
  signal: AbortSignal
) {
  return requestPracticeContent(
    `${base(profileId)}/options`,
    listeningPracticeOptionsSchema.refine(
      (value) => value.learningProfileId === profileId
    ),
    signal
  )
}
export function startListeningPractice(
  profileId: string,
  payload: StartListeningPracticeRequest,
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
    startListeningPracticeSchema.parse(payload)
  )
}
export function getListeningPractice(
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
export function listListeningPractice(
  profileId: string,
  filters: { topicCode?: string; status?: ListeningPracticeStatus },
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
    listeningHistoryPageSchema.refine((value) =>
      value.items.every((item) => item.learningProfileId === profileId)
    ),
    signal
  )
}
export function answerListeningPractice(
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
export function abandonListeningPractice(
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
export function getListeningProgressSummary(
  profileId: string,
  signal: AbortSignal
) {
  return requestPracticeContent(
    `${root(profileId)}/listening-topic-progress/summary`,
    listeningProgressSummarySchema.refine(
      (value) => value.learningProfileId === profileId
    ),
    signal
  )
}
export function listListeningProgress(
  profileId: string,
  after: string | null,
  signal: AbortSignal
) {
  const query = new URLSearchParams({ pageSize: "20" })
  if (after) query.set("after", after)
  return requestPracticeContent(
    `${root(profileId)}/listening-topic-progress?${query}`,
    listeningProgressPageSchema.refine((value) =>
      value.items.every((item) => item.learningProfileId === profileId)
    ),
    signal
  )
}
export function getListeningProgress(
  profileId: string,
  topicId: string,
  signal: AbortSignal
) {
  return requestPracticeContent(
    `${root(profileId)}/listening-topic-progress/${encodeURIComponent(topicId)}`,
    listeningProgressSchema.refine(
      (value) =>
        value.learningProfileId === profileId &&
        value.learningTopicId === topicId
    ),
    signal
  )
}
