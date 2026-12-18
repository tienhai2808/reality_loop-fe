"use client"

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react"
import { useAuth } from "@/features/auth/hooks/use-auth"
import { clearPendingStarts } from "./topic-practice-pending"
import {
  topicPracticeModes,
  type TopicPracticeDetail,
  type TopicPracticeMode,
} from "./topic-practice-modes"

type PracticeState = {
  revisions: Record<string, number>
  detail: TopicPracticeDetail | null
}
type ModeState = Record<TopicPracticeMode, PracticeState>
const Context = createContext<{
  modes: ModeState
  invalidate: (mode: TopicPracticeMode, profileId: string) => void
  remember: (
    mode: TopicPracticeMode,
    detail: TopicPracticeDetail | null
  ) => void
} | null>(null)

export function TopicPracticeProvider({ children }: { children: ReactNode }) {
  const { state } = useAuth()
  const owner =
    state.status === "authenticated"
      ? `${state.user.id}:${state.sessionId}`
      : state.status
  useEffect(() => {
    if (state.status === "unauthenticated") clearPendingStarts()
    if (state.status === "authenticated") clearPendingStarts(state.user.id)
  }, [state])
  return <Scoped key={owner}>{children}</Scoped>
}
function Scoped({ children }: { children: ReactNode }) {
  const [modes, setModes] = useState<ModeState>({
    reading: { revisions: {}, detail: null },
    listening: { revisions: {}, detail: null },
  })
  const invalidate = useCallback(
    (mode: TopicPracticeMode, profileId: string) => {
      setModes((previous) => ({
        ...previous,
        [mode]: {
          ...previous[mode],
          revisions: {
            ...previous[mode].revisions,
            [profileId]: (previous[mode].revisions[profileId] ?? 0) + 1,
          },
        },
      }))
    },
    []
  )
  const remember = useCallback(
    (mode: TopicPracticeMode, detail: TopicPracticeDetail | null) => {
      setModes((previous) =>
        previous[mode].detail === detail
          ? previous
          : { ...previous, [mode]: { ...previous[mode], detail } }
      )
    },
    []
  )
  return (
    <Context.Provider value={{ modes, invalidate, remember }}>
      {children}
    </Context.Provider>
  )
}
export function useTopicPractice(
  profileId: string | null,
  mode: TopicPracticeMode = "reading"
) {
  const value = useContext(Context)
  if (!value) throw new Error("Topic practice provider is required")
  const update = value.invalidate
  const save = value.remember
  const invalidate = useCallback(() => {
    if (profileId) update(mode, profileId)
  }, [update, mode, profileId])
  const remember = useCallback(
    (detail: TopicPracticeDetail | null) => save(mode, detail),
    [save, mode]
  )
  return {
    revision: profileId ? (value.modes[mode].revisions[profileId] ?? 0) : 0,
    detail: value.modes[mode].detail,
    invalidate,
    remember,
  }
}
export function topicSessionHref(
  profileId: string,
  sessionId: string,
  mode: TopicPracticeMode = "reading"
) {
  return `${topicPracticeModes[mode].sessionBase}/${encodeURIComponent(profileId)}/${encodeURIComponent(sessionId)}`
}
export function topicHistoryHref(
  profileId: string,
  topicCode?: string,
  mode: TopicPracticeMode = "reading"
) {
  const query = new URLSearchParams({ profile: profileId })
  if (topicCode) query.set("topic", topicCode)
  return `${topicPracticeModes[mode].historyPath}?${query}`
}
