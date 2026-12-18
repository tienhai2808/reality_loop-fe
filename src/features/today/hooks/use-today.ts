"use client"

import { useCallback, useEffect, useSyncExternalStore } from "react"
import { getToday } from "../api/today-api"
import { useCatalogResource } from "@/features/language-foundations/hooks/use-catalog"
import {
  subscribeTodayQueries,
  todayQueryRevision,
} from "../model/today-query-state"

const serverRevision = () => 0
export function useToday(
  owner: string,
  profileId: string,
  profileVersion: number,
  continueLimit: number
) {
  const snapshot = useCallback(
    () => todayQueryRevision(owner, profileId),
    [owner, profileId]
  )
  const revision = useSyncExternalStore(
    subscribeTodayQueries,
    snapshot,
    serverRevision
  )
  const loader = useCallback(
    (signal: AbortSignal) => getToday(profileId, signal, continueLimit),
    [profileId, continueLimit]
  )
  const overview = useCatalogResource(
    `today:${owner}:${profileId}:${profileVersion}:${continueLimit}:${revision}`,
    loader
  )
  const reload = overview.reload
  useEffect(() => {
    function refetch() {
      if (document.visibilityState === "visible") void reload()
    }
    window.addEventListener("focus", refetch)
    return () => window.removeEventListener("focus", refetch)
  }, [reload])
  return overview
}
