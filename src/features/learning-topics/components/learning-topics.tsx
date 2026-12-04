"use client"

import Link from "next/link"
import { useCallback, type ReactNode } from "react"
import { useSearchParams } from "next/navigation"
import { ArrowLeft, ArrowRight, Play } from "lucide-react"
import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { useAuth } from "@/features/auth/hooks/use-auth"
import { useCurrentLearningProfile } from "@/features/learning-profile/hooks/use-current-learning-profile"
import { languageLabel } from "@/features/learning-profile/lib/language-options"
import { useCatalogResource } from "@/features/language-foundations/hooks/use-catalog"
import {
  CatalogFeedback,
  CatalogLoading,
  ContentUnavailable,
} from "@/features/language-foundations/components/catalog-feedback"
import { FoundationsLanguageShell } from "@/features/language-foundations/components/foundations-language-shell"
import {
  getLearningTopic,
  listLearningTopics,
} from "../api/learning-topics-api"
import { LearningTopicReference } from "./learning-topic-reference"
import { LearningTopicPractice } from "./learning-topic-practice"

export function topicHref(
  languageOverride?: string,
  topic?: string,
  practice = false
) {
  const base = `/learn/topics${topic === undefined ? "" : `/${encodeURIComponent(topic)}${practice ? "/practice" : ""}`}`
  if (!languageOverride) return base
  return `${base}?${new URLSearchParams({ language: languageOverride })}`
}
export function LearningTopics({
  topicCode,
  practice = false,
}: {
  topicCode?: string
  practice?: boolean
}) {
  const { state: auth } = useAuth()
  const { state } = useCurrentLearningProfile()
  const search = useSearchParams()
  const profile = state.current?.profile
  if (auth.status !== "authenticated" || !profile) return null
  const languageOverride = search.get("language") ?? undefined
  const language = languageOverride ?? profile.targetLanguage
  return (
    <FoundationsLanguageShell
      key={`${auth.user.id}:${auth.sessionId}:${profile.id}:${language}:${profile.explanationLanguage}:${topicCode}:${practice}`}
      languageCode={language}
      locale={profile.explanationLanguage}
      browsingCatalog={!!languageOverride}
    >
      <div className="min-w-0 max-w-4xl space-y-6">
        {topicCode ? (
          <Link
            href={
              practice
                ? topicHref(languageOverride, topicCode)
                : topicHref(languageOverride)
            }
            className="inline-flex min-h-8 items-center gap-1.5 rounded-sm text-sm text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            {practice ? "Về chủ đề" : "Các chủ đề"}
          </Link>
        ) : null}
        {topicCode ? (
          <TopicContent
            language={language}
            languageOverride={languageOverride}
            locale={profile.explanationLanguage}
            topicCode={topicCode}
            practice={practice}
          />
        ) : (
          <TopicCatalog
            language={language}
            languageOverride={languageOverride}
            locale={profile.explanationLanguage}
          />
        )}
      </div>
    </FoundationsLanguageShell>
  )
}
export function TranslationNote({
  locale,
  fallback,
}: {
  locale: string | null
  fallback: boolean
}) {
  return fallback ? (
    <p className="text-xs leading-5 text-muted-foreground">
      {locale
        ? `Bản dịch · ${languageLabel(locale)}`
        : "Hiển thị bằng ngôn ngữ gốc"}
    </p>
  ) : null
}
function TopicCatalog({
  language,
  languageOverride,
  locale,
}: {
  language: string
  languageOverride?: string
  locale: string
}) {
  const loader = useCallback(
    (signal: AbortSignal) => listLearningTopics(language, locale, signal),
    [language, locale]
  )
  const resource = useCatalogResource(
    `learning-topics:${language}:${locale}`,
    loader
  )
  return (
    <section className="space-y-4">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Chủ đề học</h1>
        <p className="text-sm leading-6 text-muted-foreground">
          Xem quy tắc đọc, bảng tra cứu theo ngữ cảnh và luyện đọc nhanh.
        </p>
      </header>
      {resource.status === "loading" ? (
        <CatalogLoading label="Đang tải chủ đề…" />
      ) : null}
      {resource.error?.status === 404 ? (
        <ContentUnavailable title="Chưa có chủ đề cho ngôn ngữ này">
          Các chủ đề sẽ xuất hiện khi được xuất bản.
        </ContentUnavailable>
      ) : (
        <CatalogFeedback
          error={resource.error}
          onRetry={() => void resource.reload()}
        />
      )}
      {resource.data?.length === 0 ? (
        <ContentUnavailable title="Chưa có chủ đề">
          Bạn có thể quay lại sau để xem nội dung mới.
        </ContentUnavailable>
      ) : null}
      {resource.data?.length ? (
        <ul className="divide-y divide-border border-y border-border">
          {resource.data.map((topic) => (
            <li key={topic.id}>
              <Link
                className="group flex min-h-14 items-center justify-between gap-4 rounded-md px-3 py-3.5 outline-none transition-colors hover:bg-muted/70 focus-visible:ring-2 focus-visible:ring-ring"
                href={topicHref(languageOverride, topic.code)}
              >
                <div className="min-w-0 space-y-1">
                  <h2
                    lang={topic.translationLocale ?? language}
                    className={cn(
                      "break-words text-base font-medium transition-colors group-hover:text-primary",
                      (topic.translationLocale ?? language) === "ja" && "font-ja"
                    )}
                  >
                    {topic.name}
                  </h2>
                  <TranslationNote
                    locale={topic.translationLocale}
                    fallback={topic.isTranslationFallback}
                  />
                </div>
                <ArrowRight
                  className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
                  aria-hidden="true"
                />
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  )
}
function TopicContent({
  language,
  languageOverride,
  locale,
  topicCode,
  practice,
}: {
  language: string
  languageOverride?: string
  locale: string
  topicCode: string
  practice: boolean
}) {
  const loader = useCallback(
    (signal: AbortSignal) =>
      getLearningTopic(language, topicCode, locale, signal),
    [language, topicCode, locale]
  )
  const resource = useCatalogResource(
    `learning-topic:${language}:${topicCode}:${locale}`,
    loader
  )
  const topic = resource.data?.topic
  return (
    <div className="space-y-8">
      {resource.status === "loading" ? (
        <CatalogLoading label="Đang tải nội dung chủ đề…" />
      ) : null}
      {resource.error?.status === 404 ? (
        <ContentUnavailable title="Không tìm thấy chủ đề">
          Chủ đề này chưa được xuất bản hoặc hiện không có.
        </ContentUnavailable>
      ) : (
        <CatalogFeedback
          error={resource.error}
          onRetry={() => void resource.reload()}
        />
      )}
      {topic ? (
        <header className="space-y-3">
          <div className="space-y-1">
            <h1
              lang={topic.translationLocale ?? language}
              className={cn(
                "break-words text-2xl font-semibold tracking-tight",
                (topic.translationLocale ?? language) === "ja" && "font-ja"
              )}
            >
              {topic.name}
            </h1>
            <TranslationNote
              locale={topic.translationLocale}
              fallback={topic.isTranslationFallback}
            />
          </div>
          {practice ? null : (
            <div>
              <Link
                className={buttonVariants({ variant: "default", size: "sm" })}
                href={topicHref(languageOverride, topicCode, true)}
              >
                <Play className="size-4 shrink-0" aria-hidden="true" />
                <span>Luyện đọc</span>
              </Link>
            </div>
          )}
        </header>
      ) : null}
      {practice ? (
        resource.error?.status !== 404 ? (
          <LearningTopicPractice
            language={language}
            topicCode={topicCode}
            backHref={topicHref(languageOverride, topicCode)}
            refreshContent={resource.reload}
            available={!!resource.data}
          />
        ) : null
      ) : (
        <>
          {resource.data ? (
            <>
              <ContentSection title="Giới thiệu">
                {resource.data.introduction === null ? (
                  <p className="text-sm text-muted-foreground">
                    Chưa có phần giới thiệu bằng ngôn ngữ giải thích đã chọn.
                  </p>
                ) : (
                  <p
                    lang={topic?.translationLocale ?? language}
                    className={cn(
                      "whitespace-pre-line break-words text-base leading-8",
                      (topic?.translationLocale ?? language) === "ja" &&
                        "font-ja"
                    )}
                  >
                    {resource.data.introduction}
                  </p>
                )}
              </ContentSection>
              <ContentSection title="Quy tắc đọc">
                {resource.data.rules.length ? (
                  <ol className="divide-y divide-border border-y border-border">
                    {resource.data.rules.map((rule) => (
                      <li key={rule.id} className="space-y-3 py-5">
                        <div className="space-y-1">
                          <h3
                            lang={rule.translationLocale ?? language}
                            className={cn(
                              "break-words text-base font-medium",
                              (rule.translationLocale ?? language) === "ja" &&
                                "font-ja"
                            )}
                          >
                            {rule.name}
                          </h3>
                          <TranslationNote
                            locale={rule.translationLocale}
                            fallback={rule.isTranslationFallback}
                          />
                        </div>
                        {rule.explanation === null ? (
                          <p className="text-sm text-muted-foreground">
                            Chưa có bản giải thích.
                          </p>
                        ) : (
                          <p
                            lang={rule.translationLocale ?? language}
                            className={cn(
                              "whitespace-pre-line break-words text-sm leading-7 text-foreground/90",
                              (rule.translationLocale ?? language) === "ja" &&
                                "font-ja"
                            )}
                          >
                            {rule.explanation}
                          </p>
                        )}
                        {rule.usageNote !== null ? (
                          <div
                            className="space-y-1 rounded-r-md border-l-2 border-primary/60 bg-surface-subtle p-3.5"
                            aria-label="Lưu ý"
                          >
                            <span className="block text-xs font-semibold text-foreground">
                              Lưu ý
                            </span>
                            <p
                              lang={rule.translationLocale ?? language}
                              className={cn(
                                "whitespace-pre-line break-words text-sm leading-6 text-muted-foreground",
                                (rule.translationLocale ?? language) === "ja" &&
                                  "font-ja"
                              )}
                            >
                              {rule.usageNote}
                            </p>
                          </div>
                        ) : null}
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Chưa có quy tắc đọc được xuất bản.
                  </p>
                )}
              </ContentSection>
            </>
          ) : null}
          {resource.error?.status !== 404 ? (
            <LearningTopicReference language={language} topicCode={topicCode} />
          ) : null}
        </>
      )}
    </div>
  )
}
function ContentSection({
  title,
  children,
}: {
  title: string
  children: ReactNode
}) {
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold">{title}</h2>
      {children}
    </section>
  )
}
