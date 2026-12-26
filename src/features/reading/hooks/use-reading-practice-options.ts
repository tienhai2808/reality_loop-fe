"use client"

import { useCallback, useState } from "react"
import { useCatalogPage } from "@/features/language-foundations/hooks/use-catalog"
import { getReadingPracticeOptions } from "../api/reading-practice-api"
import type { ReadingPracticeOptions } from "../api/reading-practice-schemas"

type Policy = Omit<ReadingPracticeOptions, "passages" | "nextCursor">
export function useReadingPracticeOptions(profileId: string) {
  const [policy, setPolicy] = useState<Policy | null>(null)
  const loader = useCallback(
    async (after: string | null, signal: AbortSignal) => {
      const page = await getReadingPracticeOptions(profileId, after, signal)
      if (!signal.aborted)
        setPolicy({
          learningProfileId: page.learningProfileId,
          languageId: page.languageId,
          languageCode: page.languageCode,
          explanationLanguage: page.explanationLanguage,
          minQuestionCount: page.minQuestionCount,
          maxQuestionCount: page.maxQuestionCount,
          defaultQuestionCount: page.defaultQuestionCount,
        })
      return { items: page.passages, nextCursor: page.nextCursor }
    },
    [profileId]
  )
  const options = useCatalogPage(`reading-options:${profileId}:20`, loader)
  return { ...options, policy }
}
