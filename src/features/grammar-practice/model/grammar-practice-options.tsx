"use client"

import { createContext, useCallback, useContext, type ReactNode } from "react"
import { useCatalogResource } from "@/features/language-foundations/hooks/use-catalog"
import { getGrammarPracticeOptions } from "../api/grammar-practice-api"

function useOptions(profileId: string) {
  const loader = useCallback(
    (signal: AbortSignal) => getGrammarPracticeOptions(profileId, signal),
    [profileId]
  )
  return useCatalogResource(`grammar-practice-options:${profileId}`, loader)
}
const Context = createContext<ReturnType<typeof useOptions> | null>(null)

// One options request serves the catalog and its selected detail pane.
export function GrammarPracticeOptionsProvider({
  profileId,
  children,
}: {
  profileId: string
  children: ReactNode
}) {
  const options = useOptions(profileId)
  return <Context.Provider value={options}>{children}</Context.Provider>
}

export function useGrammarPracticeOptions() {
  return useContext(Context)
}
