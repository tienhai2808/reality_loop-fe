"use client"

import Link from "next/link"
import { useCallback } from "react"
import { ArrowRight, HelpCircle } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { PageHeader } from "@/components/shared/page-header"
import { useAuth } from "@/features/auth/hooks/use-auth"
import { useCurrentLearningProfile } from "@/features/learning-profile/hooks/use-current-learning-profile"
import { useCatalogPage } from "@/features/language-foundations/hooks/use-catalog"
import {
  CatalogFeedback,
  CatalogLoading,
  ContentUnavailable,
} from "@/features/language-foundations/components/catalog-feedback"
import { listReadingPassages } from "../api/reading-api"
import { readingMessages as messages } from "../messages"
import {
  ReadingProgressOverview,
  ReadingProgressRemainder,
  ReadingRowBadge,
  useReadingProgressPage,
} from "./reading-progress"
import { ReadingTranslationNote } from "./reading-content"

export function ReadingCatalog() {
  const { state: auth } = useAuth()
  const { state } = useCurrentLearningProfile()
  const profile = state.current?.profile
  if (auth.status !== "authenticated" || !profile) return null
  return (
    <PassageList
      key={`${auth.user.id}:${auth.sessionId}:${profile.id}:${profile.version}:${profile.targetLanguage}:${profile.explanationLanguage}`}
      profileId={profile.id}
      language={profile.targetLanguage}
      locale={profile.explanationLanguage}
    />
  )
}
function PassageList({
  profileId,
  language,
  locale,
}: {
  profileId: string
  language: string
  locale: string
}) {
  const progress = useReadingProgressPage(profileId)
  const loader = useCallback(
    (after: string | null, signal: AbortSignal) =>
      listReadingPassages(language, locale, after, signal),
    [language, locale]
  )
  const catalog = useCatalogPage(`reading:${language}:${locale}:20`, loader)
  return (
    <section className="max-w-4xl space-y-5">
      <PageHeader>
        <PageHeader.Title>{messages.navigation}</PageHeader.Title>
        <PageHeader.Description>{messages.description}</PageHeader.Description>
      </PageHeader>
      <ReadingProgressOverview profileId={profileId} />
      {catalog.status === "loading" ? (
        <CatalogLoading label={messages.loadingCatalog} />
      ) : null}
      {catalog.error?.status === 404 ? (
        <ContentUnavailable title={messages.unavailableLanguage}>
          Các bài đọc sẽ xuất hiện tại đây khi được xuất bản.
        </ContentUnavailable>
      ) : (
        <CatalogFeedback
          error={catalog.error}
          onRetry={() =>
            void (catalog.data?.nextCursor && catalog.error?.status !== 400
              ? catalog.loadMore()
              : catalog.reload())
          }
        />
      )}
      {catalog.status === "ready" && catalog.data.items.length === 0 ? (
        <ContentUnavailable title={messages.catalogEmpty}>
          Bạn có thể quay lại sau để xem bài đọc mới.
        </ContentUnavailable>
      ) : null}
      {catalog.data?.items.length && catalog.error?.status !== 404 ? (
        <ul className="divide-y divide-border border-y border-border">
          {catalog.data.items.map((passage) => {
            const titleLang = passage.translationLocale ?? language
            const statistics = progress.data?.items.find(
              (item) => item.readingPassageId === passage.id
            )
            return (
              <li key={passage.id}>
                <Link
                  href={`/learn/reading/${encodeURIComponent(passage.code)}`}
                  className="group flex min-h-14 items-center justify-between gap-4 rounded-md px-3 py-4 outline-none transition-colors hover:bg-muted/70 focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="space-y-0.5">
                      <h2
                        lang={titleLang}
                        className={cn(
                          "text-base font-semibold leading-snug text-foreground transition-colors group-hover:text-primary [overflow-wrap:break-word]",
                          titleLang === "ja" && "font-ja"
                        )}
                      >
                        {passage.title}
                      </h2>
                      {passage.nativeTitle !== passage.title ? (
                        <p
                          lang={language}
                          className={cn(
                            "text-sm text-muted-foreground [overflow-wrap:break-word]",
                            language === "ja" && "font-ja"
                          )}
                        >
                          {passage.nativeTitle}
                        </p>
                      ) : null}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      {passage.canPractice ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-border/80 bg-surface-subtle px-2.5 py-0.5 text-[11px] font-medium tabular-nums text-muted-foreground">
                          <HelpCircle
                            className="size-3 shrink-0"
                            aria-hidden="true"
                          />
                          <span>
                            {messages.questionCount(
                              passage.availableQuestionCount
                            )}
                          </span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded-full border border-border/80 bg-surface-subtle px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                          {messages.questionsUnavailable}
                        </span>
                      )}
                      <ReadingTranslationNote
                        locale={passage.translationLocale}
                        fallback={passage.isTranslationFallback}
                      />
                      <ReadingRowBadge
                        value={statistics}
                        loading={progress.status === "loading"}
                        hasMore={!!progress.data?.nextCursor}
                      />
                    </div>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1.5 text-sm font-medium text-primary">
                    <span className="hidden sm:inline">
                      {messages.openPassage}
                    </span>
                    <ArrowRight
                      aria-hidden="true"
                      className="size-4 transition-transform group-hover:translate-x-0.5"
                    />
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      ) : null}
      {catalog.data?.nextCursor && !catalog.error ? (
        <Button
          variant="outline"
          disabled={catalog.loadingMore}
          aria-busy={catalog.loadingMore}
          onClick={() => void catalog.loadMore()}
        >
          {catalog.loadingMore
            ? messages.loadingMore
            : messages.loadMorePassages}
        </Button>
      ) : null}
      <ReadingProgressRemainder
        profileId={profileId}
        page={progress}
        catalogIds={catalog.data?.items.map((item) => item.id) ?? []}
      />
    </section>
  )
}
