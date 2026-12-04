"use client"

import { useEffect } from "react"
import { usePathname, useSearchParams } from "next/navigation"
import { useAuth } from "@/features/auth/hooks/use-auth"
import { useCurrentLearningProfile } from "@/features/learning-profile/hooks/use-current-learning-profile"
import { stopPronunciationPlayback } from "./pronunciation-audio-button"

export function LearningAudioScope() {
  const pathname = usePathname()
  const search = useSearchParams().toString()
  const { state: auth } = useAuth()
  const { state } = useCurrentLearningProfile()
  const profile = state.current?.profile
  const owner =
    auth.status === "authenticated" ? `${auth.user.id}:${auth.sessionId}` : null
  useEffect(
    () => () => stopPronunciationPlayback(),
    [
      owner,
      profile?.id,
      profile?.version,
      profile?.targetLanguage,
      profile?.explanationLanguage,
      pathname,
      search,
    ]
  )
  return null
}
