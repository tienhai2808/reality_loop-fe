"use client"

import Link from "next/link"
import { useCallback } from "react"
import { ArrowLeft, BookText, HelpCircle } from "lucide-react"
import { buttonVariants } from "@/components/ui/button"
import { useAuth } from "@/features/auth/hooks/use-auth"
import { useCurrentLearningProfile } from "@/features/learning-profile/hooks/use-current-learning-profile"
import { useCatalogResource } from "@/features/language-foundations/hooks/use-catalog"
import {
  CatalogFeedback,
  CatalogLoading,
} from "@/features/language-foundations/components/catalog-feedback"
import { getReadingPassage } from "../api/reading-api"
import { readingMessages as messages } from "../messages"
import { ReadingContent, ReadingTranslationNote } from "./reading-content"
import { ReadingPracticeStart } from "./reading-practice-start"

export function ReadingWorkspace({ code }: { code: string }) {
  const { state: auth } = useAuth()
  const { state } = useCurrentLearningProfile()
  const profile = state.current?.profile
  if (auth.status !== "authenticated" || !profile) return null
  return (
    <Workspace
      key={`${auth.user.id}:${auth.sessionId}:${profile.id}:${profile.version}:${profile.targetLanguage}:${profile.explanationLanguage}:${code}`}
      profileId={profile.id}
      language={profile.targetLanguage}
      locale={profile.explanationLanguage}
      code={code}
    />
  )
}
function Workspace({
  profileId,
  language,
  locale,
  code,
}: {
  profileId: string
  language: string
  locale: string
  code: string
}) {
  const loader = useCallback(
    (signal: AbortSignal) => getReadingPassage(language, code, locale, signal),
    [language, code, locale]
  )
  const source = useCatalogResource(
    `reading-detail:${language}:${locale}:${code}`,
    loader
  )
  const detail = source.data
  return (
    <div className="space-y-6">
      <Link
        href="/learn/reading"
        className="inline-flex min-h-8 items-center gap-1.5 rounded-sm text-sm text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        {messages.backToCatalog}
      </Link>
      {source.status === "loading" ? (
        <CatalogLoading label={messages.loadingPassage} />
      ) : null}
      <CatalogFeedback
        error={source.error}
        onRetry={() => void source.reload()}
      />
      {detail ? (
        <>
          <header className="space-y-1.5">
            <h1
              lang={detail.passage.translationLocale ?? language}
              className="text-2xl font-semibold leading-snug tracking-tight"
            >
              {detail.passage.title}
            </h1>
            <ReadingTranslationNote
              locale={detail.passage.translationLocale}
              fallback={detail.passage.isTranslationFallback}
            />
          </header>
          <nav
            className="flex flex-wrap gap-2 text-sm lg:hidden"
            aria-label={messages.navigation}
          >
            <a
              className={buttonVariants({ variant: "outline", size: "sm" })}
              href="#reading-passage"
            >
              <BookText className="size-4" aria-hidden="true" />
              {messages.passageLink}
            </a>
            <a
              className={buttonVariants({ variant: "outline", size: "sm" })}
              href="#reading-questions"
            >
              <HelpCircle className="size-4" aria-hidden="true" />
              {messages.practice.title}
            </a>
          </nav>
          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
            <ReadingContent
              key={detail.passage.version}
              detail={detail}
              language={language}
            />
            <section
              id="reading-questions"
              className="min-w-0 scroll-mt-20 space-y-5 rounded-lg border border-border bg-surface p-5 lg:sticky lg:top-20"
              aria-label={messages.practice.title}
            >
              <h2 className="text-base font-semibold tracking-tight">
                {messages.practice.title}
              </h2>
              <ReadingPracticeStart
                profileId={profileId}
                code={code}
                detail={detail}
                refreshMaterial={source.reload}
              />
            </section>
          </div>
        </>
      ) : source.error?.status === 404 ? (
        <ReadingPracticeStart
          profileId={profileId}
          code={code}
          detail={null}
          refreshMaterial={source.reload}
        />
      ) : null}
    </div>
  )
}
