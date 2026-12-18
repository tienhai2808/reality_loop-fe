import {
  FoundationsError,
  normalizeFoundationsError,
} from "@/features/language-foundations/api/language-foundations-errors"
import { readingMessages as messages } from "../messages"

export class ReadingError extends FoundationsError {}

export function normalizeReadingError(value: unknown): FoundationsError {
  if (value instanceof ReadingError) return value
  const error = normalizeFoundationsError(value)
  const message = {
    400: messages.errors.invalid,
    401: messages.errors.unauthorized,
    403: messages.errors.forbidden,
    404: messages.unavailablePassage,
    409: messages.errors.conflict,
    413: messages.errors.oversized,
    429: messages.errors.rateLimited,
  }[error.status ?? 0]
  return new ReadingError(
    message ??
      (error.status === null
        ? messages.errors.network
        : messages.errors.server),
    error.status,
    error.retryAt,
    error.traceId
  )
}
