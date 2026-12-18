import { z } from "zod"
import { startTopicPracticeSchema } from "../api/learning-topic-practice-schemas"

import type { TopicPracticeMode } from "./topic-practice-modes"

const prefixes = {
  reading: "rl.topic-practice.pending.",
  listening: "rl.listening-practice.pending.",
}
const pendingSchema = z.object({
  profileId: z.string().min(1),
  payload: startTopicPracticeSchema,
  createdAt: z.number(),
  retryAt: z.number().optional(),
})
export type PendingTopicStart = z.infer<typeof pendingSchema>
const userPrefix = (userId: string, mode: TopicPracticeMode) =>
  `${prefixes[mode]}${encodeURIComponent(userId)}.`
const key = (
  userId: string,
  pending: PendingTopicStart,
  mode: TopicPracticeMode
) =>
  `${userPrefix(userId, mode)}${encodeURIComponent(pending.profileId)}.${pending.payload.requestId}`
export function savePendingStart(
  userId: string,
  pending: PendingTopicStart,
  mode: TopicPracticeMode = "reading"
) {
  const value = pendingSchema.parse(pending)
  localStorage.setItem(key(userId, value, mode), JSON.stringify(value))
}
export function removePendingStart(
  userId: string,
  pending: PendingTopicStart,
  mode: TopicPracticeMode = "reading"
) {
  localStorage.removeItem(key(userId, pending, mode))
}
export function readPendingStarts(
  userId: string,
  profileId: string,
  topicCode: string,
  mode: TopicPracticeMode = "reading"
): PendingTopicStart[] {
  const values: PendingTopicStart[] = []
  for (let index = 0; index < localStorage.length; index++) {
    const name = localStorage.key(index)
    if (
      !name?.startsWith(
        `${userPrefix(userId, mode)}${encodeURIComponent(profileId)}.`
      )
    )
      continue
    try {
      const parsed = pendingSchema.safeParse(
        JSON.parse(localStorage.getItem(name) ?? "null")
      )
      if (
        parsed.success &&
        parsed.data.profileId === profileId &&
        parsed.data.payload.topicCode === topicCode
      )
        values.push(parsed.data)
    } catch {
      /* Ignore malformed metadata without sending it. */
    }
  }
  return values.sort((a, b) => a.createdAt - b.createdAt)
}
// Supplying a user retains only that user's pending operations. Logout clears all.
export function clearPendingStarts(keepUserId?: string) {
  try {
    for (const name of Object.keys(localStorage)) {
      if (
        Object.values(prefixes).some(
          (prefix) =>
            name.startsWith(prefix) &&
            (!keepUserId ||
              !name.startsWith(`${prefix}${encodeURIComponent(keepUserId)}.`))
        )
      )
        localStorage.removeItem(name)
    }
  } catch {
    /* Storage may be disabled. Starting a session reports that locally. */
  }
}
