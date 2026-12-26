import { z } from "zod"
import { requestPracticeContent } from "@/features/writing-system-practice/api/practice-api"
import {
  FoundationsError,
  normalizeFoundationsError,
} from "@/features/language-foundations/api/language-foundations-errors"
import { readingMessages as messages } from "../messages"
import {
  readingPracticeOptionsSchema,
  startReadingPracticeSchema,
  readingSessionDetailSchema,
  readingSessionPageSchema,
  answerReadingPracticeSchema,
  abandonReadingPracticeSchema,
  readingProgressSummarySchema,
  readingProgressPageSchema,
  readingPassageProgressSchema,
  type StartReadingPracticeRequest,
  type ReadingPracticeStatus,
} from "./reading-practice-schemas"

const root = (profileId: string) => `/${encodeURIComponent(profileId)}`
const base = (profileId: string) => `${root(profileId)}/reading-practice`
const sessionPath = (profileId: string, sessionId: string) =>
  `${base(profileId)}/sessions/${encodeURIComponent(sessionId)}`
const detail = (profileId: string, sessionId?: string) =>
  readingSessionDetailSchema.refine(
    (value) =>
      value.session.learningProfileId === profileId &&
      (sessionId === undefined || value.session.id === sessionId)
  )
async function request<T>(
  path: string,
  schema: z.ZodType<T>,
  signal: AbortSignal,
  body?: object
): Promise<T> {
  if (body && new TextEncoder().encode(JSON.stringify(body)).byteLength > 4096)
    throw new FoundationsError(messages.practice.errors.oversized, 413)
  try {
    return await requestPracticeContent(path, schema, signal, body)
  } catch (value) {
    const error = normalizeFoundationsError(value)
    const copy: Record<number, string> = {
      400: messages.practice.errors.invalid,
      404: messages.practice.errors.unavailable,
      409: messages.practice.errors.changed,
      413: messages.practice.errors.oversized,
    }
    throw new FoundationsError(
      copy[error.status ?? 0] ?? error.message,
      error.status,
      error.retryAt,
      error.traceId
    )
  }
}
export function getReadingPracticeOptions(
  profileId: string,
  after: string | null,
  signal: AbortSignal
) {
  const query = new URLSearchParams({ pageSize: "20" })
  if (after) query.set("after", after)
  return request(
    `${base(profileId)}/options?${query}`,
    readingPracticeOptionsSchema.refine(
      (value) => value.learningProfileId === profileId
    ),
    signal
  )
}
export function startReadingPractice(
  profileId: string,
  payload: StartReadingPracticeRequest,
  signal: AbortSignal
) {
  const body = startReadingPracticeSchema.parse(payload)
  return request(
    `${base(profileId)}/sessions`,
    detail(profileId).refine(
      (value) =>
        value.session.requestId === body.requestId &&
        value.session.passageCode === body.passageCode &&
        value.session.passageVersion === body.passageVersion &&
        (body.questionCount === undefined ||
          body.questionCount === value.session.questionCount)
    ),
    signal,
    body
  )
}
export function getReadingPractice(
  profileId: string,
  sessionId: string,
  signal: AbortSignal
) {
  return request(
    sessionPath(profileId, sessionId),
    detail(profileId, sessionId),
    signal
  )
}
export function listReadingPractice(
  profileId: string,
  filters: { status?: ReadingPracticeStatus; passageCode?: string },
  before: string | null,
  signal: AbortSignal,
  pageSize = 20
) {
  const query = new URLSearchParams({ pageSize: String(pageSize) })
  if (filters.status) query.set("status", filters.status)
  if (filters.passageCode) query.set("passageCode", filters.passageCode)
  if (before) query.set("before", before)
  return request(
    `${base(profileId)}/sessions?${query}`,
    readingSessionPageSchema.refine((value) =>
      value.items.every((item) => item.learningProfileId === profileId)
    ),
    signal
  )
}
export function answerReadingPractice(
  profileId: string,
  sessionId: string,
  itemId: string,
  payload: { selectedOptionIndex: number; version: number },
  signal: AbortSignal
) {
  return request(
    `${sessionPath(profileId, sessionId)}/items/${encodeURIComponent(itemId)}/answer`,
    detail(profileId, sessionId),
    signal,
    answerReadingPracticeSchema.parse(payload)
  )
}
export function abandonReadingPractice(
  profileId: string,
  sessionId: string,
  payload: { version: number },
  signal: AbortSignal
) {
  return request(
    `${sessionPath(profileId, sessionId)}/abandon`,
    detail(profileId, sessionId),
    signal,
    abandonReadingPracticeSchema.parse(payload)
  )
}
export function getReadingProgressSummary(
  profileId: string,
  signal: AbortSignal
) {
  return request(
    `${root(profileId)}/reading-passage-progress/summary`,
    readingProgressSummarySchema.refine(
      (value) => value.learningProfileId === profileId
    ),
    signal
  )
}
export function listReadingProgress(
  profileId: string,
  after: string | null,
  signal: AbortSignal
) {
  const query = new URLSearchParams({ pageSize: "20" })
  if (after) query.set("after", after)
  return request(
    `${root(profileId)}/reading-passage-progress?${query}`,
    readingProgressPageSchema.refine((value) =>
      value.items.every((item) => item.learningProfileId === profileId)
    ),
    signal
  )
}
export function getReadingPassageProgress(
  profileId: string,
  passageId: string,
  signal: AbortSignal
) {
  return request(
    `${root(profileId)}/reading-passage-progress/${encodeURIComponent(passageId)}`,
    readingPassageProgressSchema.refine(
      (value) =>
        value.learningProfileId === profileId &&
        value.readingPassageId === passageId
    ),
    signal
  )
}
