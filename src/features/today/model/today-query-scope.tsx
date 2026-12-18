"use client"

import { useEffect } from "react"
import { useAuth } from "@/features/auth/hooks/use-auth"
import { clearTodayQueries } from "./today-query-state"

export function TodayQueryScope() {
  const { state } = useAuth()
  const owner =
    state.status === "authenticated"
      ? `${state.user.id}:${state.sessionId}`
      : null
  useEffect(() => {
    clearTodayQueries()
    return clearTodayQueries
  }, [owner])
  return null
}
