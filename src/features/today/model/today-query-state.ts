import { getStoredAuthSession } from "@/features/auth/model/auth-session-store"
import type { FoundationsError } from "@/features/language-foundations/api/language-foundations-errors"

// Only freshness revisions and Retry-After are shared. Personal overview DTOs stay
// in the mounted resource; inactive profiles never cause background requests.
const revisions = new Map<string, number>()
const backoffs = new Map<string, FoundationsError>()
const listeners = new Set<() => void>()
const key = (owner: string, profileId: string) => `${owner}:${profileId}`
export function getTodayQueryOwner(): string | null {
  const session = getStoredAuthSession()
  return session ? `${session.user.id}:${session.sessionId}` : null
}
export function subscribeTodayQueries(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
export function todayQueryRevision(owner: string, profileId: string): number {
  return revisions.get(key(owner, profileId)) ?? 0
}
export function invalidateToday(profileId: string, owner: string | null) {
  if (!owner || owner !== getTodayQueryOwner()) return
  const query = key(owner, profileId)
  revisions.set(query, (revisions.get(query) ?? 0) + 1)
  for (const listener of listeners) listener()
}
// All learning request helpers take /{profileId}/... paths. Never inspect bodies.
export function invalidateTodayForLearningPath(
  path: string,
  owner: string | null
) {
  const encodedId = path.split(/[/?]/)[1]
  if (!encodedId || encodedId === "current" || encodedId === "options") return
  try {
    invalidateToday(decodeURIComponent(encodedId), owner)
  } catch {
    /* Invalid paths cannot identify a query. */
  }
}
export function clearTodayQueries() {
  revisions.clear()
  backoffs.clear()
  for (const listener of listeners) listener()
}
export function getTodayBackoff(owner: string, profileId: string) {
  const query = key(owner, profileId)
  const error = backoffs.get(query)
  if (error?.retryAt && error.retryAt > Date.now()) return error
  backoffs.delete(query)
  return null
}
export function rememberTodayBackoff(
  owner: string,
  profileId: string,
  error: FoundationsError
) {
  if (owner === getTodayQueryOwner() && error.retryAt)
    backoffs.set(key(owner, profileId), error)
}
