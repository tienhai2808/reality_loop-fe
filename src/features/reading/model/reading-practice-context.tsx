"use client"

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react"
import {
  invalidateToday,
  getTodayQueryOwner,
} from "@/features/today/model/today-query-state"
import { useAuth } from "@/features/auth/hooks/use-auth"
import {
  startReadingPracticeSchema,
  type StartReadingPracticeRequest,
  type ReadingPracticeSessionDetail,
} from "../api/reading-practice-schemas"

const prefix = "rl.reading-practice.pending."
const startKey = (profileId: string, code: string) =>
  `${encodeURIComponent(profileId)}:${encodeURIComponent(code)}`
const storageKey = (userId: string, profileId: string, code: string) =>
  `${prefix}${encodeURIComponent(userId)}:${startKey(profileId, code)}`
function readStoredStart(
  userId: string,
  profileId: string,
  code: string
): StartReadingPracticeRequest | null {
  try {
    const parsed = startReadingPracticeSchema.safeParse(
      JSON.parse(
        localStorage.getItem(storageKey(userId, profileId, code)) ?? "null"
      )
    )
    return parsed.success && parsed.data.passageCode === code
      ? parsed.data
      : null
  } catch {
    return null
  }
}
const Context = createContext<{
  revisions: ReadonlyMap<string, number>
  starts: ReadonlyMap<string, StartReadingPracticeRequest>
  snapshot: ReadingPracticeSessionDetail | null
  remember: (detail: ReadingPracticeSessionDetail) => void
  invalidate: (profileId: string) => void
  holdStart: (profileId: string, payload: StartReadingPracticeRequest) => void
  restoreStart: (
    profileId: string,
    code: string
  ) => StartReadingPracticeRequest | null
  forgetStart: (profileId: string, code: string, requestId: string) => void
} | null>(null)

export function ReadingPracticeProvider({ children }: { children: ReactNode }) {
  const { state } = useAuth()
  const userId = state.status === "authenticated" ? state.user.id : null
  const owner =
    state.status === "authenticated"
      ? `${state.user.id}:${state.sessionId}`
      : state.status
  useEffect(() => {
    if (state.status !== "authenticated" && state.status !== "unauthenticated")
      return
    try {
      for (const key of Object.keys(localStorage))
        if (
          key.startsWith(prefix) &&
          (!userId ||
            !key.startsWith(`${prefix}${encodeURIComponent(userId)}:`))
        )
          localStorage.removeItem(key)
    } catch {
      /* Storage may be disabled. Runtime recovery remains available. */
    }
  }, [userId, state.status])
  return (
    <Scoped key={owner} userId={userId}>
      {children}
    </Scoped>
  )
}
function Scoped({
  userId,
  children,
}: {
  userId: string | null
  children: ReactNode
}) {
  const [revisions, setRevisions] = useState<ReadonlyMap<string, number>>(
    () => new Map()
  )
  const [starts, setStarts] = useState<
    ReadonlyMap<string, StartReadingPracticeRequest>
  >(() => new Map())
  const [snapshot, remember] = useState<ReadingPracticeSessionDetail | null>(
    null
  )
  const invalidate = useCallback((profileId: string) => {
    invalidateToday(profileId, getTodayQueryOwner())
    setRevisions((previous) =>
      new Map(previous).set(profileId, (previous.get(profileId) ?? 0) + 1)
    )
  }, [])
  const holdStart = useCallback(
    (profileId: string, payload: StartReadingPracticeRequest) => {
      const value = startReadingPracticeSchema.parse(payload)
      setStarts((previous) =>
        new Map(previous).set(startKey(profileId, value.passageCode), value)
      )
      if (userId)
        try {
          localStorage.setItem(
            storageKey(userId, profileId, value.passageCode),
            JSON.stringify(value)
          )
        } catch {
          /* Keep the exact payload in runtime memory. */
        }
    },
    [userId]
  )
  const restoreStart = useCallback(
    (profileId: string, code: string) =>
      userId ? readStoredStart(userId, profileId, code) : null,
    [userId]
  )
  const forgetStart = useCallback(
    (profileId: string, code: string, requestId: string) => {
      setStarts((previous) => {
        const key = startKey(profileId, code)
        if (previous.get(key)?.requestId !== requestId) return previous
        const next = new Map(previous)
        next.delete(key)
        return next
      })
      if (
        userId &&
        readStoredStart(userId, profileId, code)?.requestId === requestId
      )
        try {
          localStorage.removeItem(storageKey(userId, profileId, code))
        } catch {
          /* Replaying a resolved UUID is safe. */
        }
    },
    [userId]
  )
  return (
    <Context.Provider
      value={{
        revisions,
        starts,
        snapshot,
        remember,
        invalidate,
        holdStart,
        restoreStart,
        forgetStart,
      }}
    >
      {children}
    </Context.Provider>
  )
}
export function useReadingPractice(profileId: string) {
  const value = useContext(Context)
  if (!value) throw new Error("Reading practice requires its provider")
  const update = value.invalidate
  const hold = value.holdStart
  const restore = value.restoreStart
  const forget = value.forgetStart
  const invalidate = useCallback(() => update(profileId), [update, profileId])
  const holdStart = useCallback(
    (payload: StartReadingPracticeRequest) => hold(profileId, payload),
    [hold, profileId]
  )
  const restoreStart = useCallback(
    (code: string) => restore(profileId, code),
    [restore, profileId]
  )
  const forgetStart = useCallback(
    (code: string, requestId: string) => forget(profileId, code, requestId),
    [forget, profileId]
  )
  return {
    revision: value.revisions.get(profileId) ?? 0,
    snapshot:
      value.snapshot?.session.learningProfileId === profileId
        ? value.snapshot
        : null,
    remember: value.remember,
    pendingStart: (code: string) => value.starts.get(startKey(profileId, code)),
    invalidate,
    holdStart,
    restoreStart,
    forgetStart,
  }
}
export const readingSessionHref = (profileId: string, sessionId: string) =>
  `/learn/reading/practice/${encodeURIComponent(profileId)}/${encodeURIComponent(sessionId)}`
export function readingHistoryHref(profileId: string, passageCode?: string) {
  const query = new URLSearchParams({ profile: profileId })
  if (passageCode) query.set("passageCode", passageCode)
  return `/learn/reading/history?${query}`
}
