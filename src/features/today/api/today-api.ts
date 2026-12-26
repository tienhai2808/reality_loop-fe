import { requestLearningProgress } from "@/features/learning-progress/api/learning-progress-api"
import {
  FoundationsError,
  normalizeFoundationsError,
} from "@/features/language-foundations/api/language-foundations-errors"
import { todayContinueLimitSchema, todayOverviewSchema } from "./today-schemas"
import {
  getTodayBackoff,
  getTodayQueryOwner,
  rememberTodayBackoff,
} from "../model/today-query-state"

export async function getToday(
  profileId: string,
  signal: AbortSignal,
  continueLimit = 5
) {
  const limit = todayContinueLimitSchema.parse(continueLimit)
  const owner = getTodayQueryOwner()
  const backoff = owner ? getTodayBackoff(owner, profileId) : null
  if (backoff) throw backoff
  const query = new URLSearchParams({ continueLimit: String(limit) })
  try {
    return await requestLearningProgress(
      `/${encodeURIComponent(profileId)}/today?${query}`,
      todayOverviewSchema.refine(
        (overview) =>
          overview.profile.id === profileId &&
          overview.vocabularyReview.learningProfileId === profileId &&
          overview.progress.learningTopics.learningProfileId === profileId &&
          overview.progress.listening.learningProfileId === profileId &&
          overview.progress.reading.learningProfileId === profileId &&
          overview.continueLearning.length <= limit
      ),
      signal
    )
  } catch (value) {
    const original = normalizeFoundationsError(value)
    const messages: Record<number, string> = {
      400: "Không tải được tổng quan với lựa chọn này. Hãy tải lại trang.",
      404: "Không tìm thấy tổng quan cho hồ sơ học này.",
      500: "Hiện chưa tải được tổng quan. Hãy thử lại sau.",
    }
    const error =
      original.status !== null && messages[original.status]
        ? new FoundationsError(
            messages[original.status],
            original.status,
            original.retryAt,
            original.traceId
          )
        : original
    if (owner) rememberTodayBackoff(owner, profileId, error)
    throw error
  }
}
