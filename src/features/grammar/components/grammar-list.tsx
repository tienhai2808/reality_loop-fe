"use client"

import Link from "next/link"
import { GrammarPracticeHistoryDrawer } from "@/features/grammar-practice/components/grammar-practice-history"
import { GrammarPracticeActions } from "@/features/grammar-practice/components/grammar-practice-setup"
import { GrammarPracticeOptionsProvider } from "@/features/grammar-practice/model/grammar-practice-options"
import { useCallback, useState } from "react"
import { useSearchParams } from "next/navigation"
import { ArrowRight, TextQuote } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/features/auth/hooks/use-auth"
import { useCurrentLearningProfile } from "@/features/learning-profile/hooks/use-current-learning-profile"
import {
  useCatalogPage,
  useCatalogResource,
} from "@/features/language-foundations/hooks/use-catalog"
import {
  CatalogFeedback,
  CatalogLoading,
  ContentUnavailable,
} from "@/features/language-foundations/components/catalog-feedback"
import {
  GrammarProgressProvider,
  useGrammarProgress,
} from "@/features/grammar-progress/model/grammar-progress-context"
import {
  GrammarProgressSummaryView,
  GrammarProgressBadge,
  useGrammarProgressPage,
  grammarStatusLabels,
} from "@/features/grammar-progress/components/grammar-progress"
import {
  grammarProgressStatusSchema,
  type GrammarProgressStatus,
} from "@/features/grammar-progress/api/grammar-progress-schemas"
import { getGrammarPoint, listGrammarPoints } from "../api/grammar-api"
import type { GrammarPointSummary } from "../api/grammar-schemas"
import { grammarHref } from "./grammar-content"
import { GrammarDetailContent } from "./grammar-detail"
import { useLearnWideLayout } from "@/features/learn/hooks/use-learn-wide-layout"
import { LearnDetailPane } from "@/features/learn/components/learn-detail-pane"

export function GrammarList() {
  const { state } = useCurrentLearningProfile()
  const { state: auth } = useAuth()
  const search = useSearchParams()
  const profile = state.current?.profile
  if (!profile || auth.status !== "authenticated") return null
  const language = search.get("language") ?? undefined
  const languageCode = language ?? profile.targetLanguage
  const selectedCode = search.get("point")
  const content = (
    <>
      <GrammarListContent
        key={`${auth.user.id}:${auth.sessionId}:${profile.id}:${languageCode}:${profile.explanationLanguage}`}
        languageCode={languageCode}
        locale={profile.explanationLanguage}
        selectedCode={selectedCode}
        languageOverride={language}
      />
      <GrammarPracticeHistoryDrawer />
    </>
  )
  return languageCode === profile.targetLanguage ? (
    <GrammarPracticeOptionsProvider
      key={`${auth.user.id}:${auth.sessionId}:${profile.id}:${profile.version}:${languageCode}:${profile.explanationLanguage}`}
      profileId={profile.id}
    >
      <GrammarProgressProvider profileId={profile.id}>
        {content}
      </GrammarProgressProvider>
    </GrammarPracticeOptionsProvider>
  ) : (
    content
  )
}

function GrammarListContent({
  languageCode,
  locale,
  selectedCode,
  languageOverride,
}: {
  languageCode: string
  locale: string
  selectedCode: string | null
  languageOverride?: string
}) {
  const loader = useCallback(
    (after: string | null, signal: AbortSignal) =>
      listGrammarPoints(languageCode, locale, after, signal),
    [languageCode, locale]
  )
  const page = useCatalogPage(`grammar:${languageCode}:${locale}:100`, loader)
  const context = useGrammarProgress()
  const [filter, setFilter] = useState<GrammarProgressStatus | undefined>()
  const progressPage = useGrammarProgressPage(filter)
  const selectedId =
    page.data?.items.find((point) => point.code === selectedCode)?.id ??
    progressPage.data?.items.find((point) => point.pointCode === selectedCode)
      ?.grammarPointId
  const detail = selectedCode ? (
    <LearnDetailPane
      label="Mẫu ngữ pháp"
      selection={selectedCode}
      closeHref={grammarHref(languageOverride)}
      triggerId={`grammar-${selectedCode}`}
    >
      <GrammarDetailContent
        key={`${languageCode}:${locale}:${selectedCode}`}
        languageCode={languageCode}
        locale={locale}
        pointCode={selectedCode}
        pointId={selectedId}
      />
    </LearnDetailPane>
  ) : null
  const wide = useLearnWideLayout()
  const selectedInList = filter
    ? progressPage.data?.items.some((point) => point.pointCode === selectedCode)
    : page.data?.items.some((point) => point.code === selectedCode)
  const summaryData = context?.summary.data
  const filterCounts: Record<"all" | GrammarProgressStatus, number | undefined> =
    {
      all: summaryData?.totalPoints,
      NotStarted: summaryData?.notStartedPoints,
      Learning: summaryData?.learningPoints,
      Completed: summaryData?.completedPoints,
    }
  return (
    <div className="grid min-w-0 items-start gap-3 lg:grid-cols-[minmax(0,0.65fr)_minmax(0,1fr)]">
      <div className="min-w-0 space-y-4">
        <GrammarPracticeActions languageCode={languageCode} />
        <GrammarProgressSummaryView />
        {context ? (
          <div
            className="flex flex-wrap gap-1.5"
            role="group"
            aria-label="Lọc tiến độ ngữ pháp"
          >
            {[undefined, ...grammarProgressStatusSchema.options].map(
              (status) => {
                const count = filterCounts[status ?? "all"]
                const active = filter === status
                return (
                  <button
                    key={status ?? "all"}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setFilter(status)}
                    className={cn(
                      "inline-flex min-h-8 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
                      active
                        ? "border-primary/40 bg-primary/10 text-primary"
                        : "border-border bg-surface text-muted-foreground hover:border-border-strong hover:text-foreground"
                    )}
                  >
                    <span>
                      {status ? grammarStatusLabels[status] : "Tất cả"}
                    </span>
                    {count !== undefined ? (
                      <span
                        className={cn(
                          "tabular-nums",
                          active ? "text-primary/80" : "text-muted-foreground/80"
                        )}
                      >
                        {count}
                      </span>
                    ) : null}
                  </button>
                )
              }
            )}
          </div>
        ) : null}
        {context ? (
          <>
            {progressPage.status === "loading" ? (
              <CatalogLoading label="Đang tải tiến độ ngữ pháp…" />
            ) : null}
            <CatalogFeedback
              error={progressPage.error}
              onRetry={() =>
                void (progressPage.data?.nextCursor &&
                progressPage.error?.status !== 400
                  ? progressPage.loadMore()
                  : progressPage.reload())
              }
            />
          </>
        ) : null}
        {page.status === "loading" ? (
          <CatalogLoading label="Đang tải ngữ pháp…" />
        ) : null}
        {page.error?.status === 404 ? (
          <ContentUnavailable title="Chưa có ngữ pháp cho ngôn ngữ này">
            Các mẫu câu sẽ xuất hiện tại đây khi được xuất bản.
          </ContentUnavailable>
        ) : (
          <CatalogFeedback
            error={page.error}
            onRetry={() =>
              void (page.data?.nextCursor && page.error?.status !== 400
                ? page.loadMore()
                : page.reload())
            }
          />
        )}
        {page.status === "ready" && !page.data.items.length ? (
          <ContentUnavailable title="Chưa có mẫu câu">
            Bạn có thể quay lại sau để xem mẫu câu mới.
          </ContentUnavailable>
        ) : null}
        {filter ? (
          <>
            {progressPage.status === "ready" &&
            !progressPage.data.items.length ? (
              <ContentUnavailable title="Chưa có mẫu câu ở trạng thái này">
                Chọn trạng thái khác để xem các mẫu ngữ pháp.
              </ContentUnavailable>
            ) : null}
            {progressPage.data && progressPage.error?.status !== 404 ? (
              <ul className="divide-y divide-border border-y border-border">
                {progressPage.data.items.map((progress) => (
                  <FilteredGrammarRow
                    key={progress.grammarPointId}
                    point={page.data?.items.find(
                      (point) => point.id === progress.grammarPointId
                    )}
                    pointCode={progress.pointCode}
                    languageCode={languageCode}
                    languageOverride={languageOverride}
                    locale={locale}
                    selectedCode={selectedCode}
                    wide={wide}
                    detail={detail}
                  />
                ))}
              </ul>
            ) : null}
          </>
        ) : page.data?.items.length && page.error?.status !== 404 ? (
          <ul className="divide-y divide-border border-y border-border">
            {page.data.items.map((point) => (
              <GrammarRow
                key={point.id}
                point={point}
                languageOverride={languageOverride}
                selectedCode={selectedCode}
                wide={wide}
                detail={detail}
                progressReady={progressPage.status === "ready"}
              />
            ))}
          </ul>
        ) : null}
        {context && progressPage.data?.nextCursor && !progressPage.error ? (
          <Button
            variant="outline"
            disabled={progressPage.loadingMore}
            aria-busy={progressPage.loadingMore}
            onClick={() => void progressPage.loadMore()}
          >
            {progressPage.loadingMore
              ? "Đang tải tiến độ…"
              : "Xem thêm tiến độ"}
          </Button>
        ) : null}
        {!filter && page.data?.nextCursor && !page.error ? (
          <Button
            variant="outline"
            disabled={page.loadingMore}
            aria-busy={page.loadingMore}
            onClick={() => void page.loadMore()}
          >
            {page.loadingMore ? "Đang tải ngữ pháp…" : "Xem thêm mẫu câu"}
          </Button>
        ) : null}
      </div>
      {wide
        ? (detail ?? <EmptyGrammarSelection />)
        : !selectedInList && page.status !== "loading"
          ? detail
          : null}
    </div>
  )
}

function EmptyGrammarSelection() {
  return (
    <div className="hidden min-h-[320px] flex-col items-center justify-center rounded-lg border border-dashed border-border/80 p-8 text-center lg:flex">
      <div className="flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <TextQuote className="size-5" aria-hidden="true" />
      </div>
      <p className="mt-3 text-sm font-medium text-foreground">
        Chưa chọn mẫu câu
      </p>
      <p className="mt-1 max-w-xs text-xs leading-relaxed text-muted-foreground">
        Chọn một mẫu ngữ pháp từ danh sách bên trái để xem cấu trúc và cách dùng
        chi tiết.
      </p>
    </div>
  )
}

type GrammarRowProps = {
  point: GrammarPointSummary
  languageOverride?: string
  selectedCode: string | null
  wide: boolean
  detail: React.ReactNode
  progressReady: boolean
}
function GrammarRow({
  point,
  languageOverride,
  selectedCode,
  wide,
  detail,
  progressReady,
}: GrammarRowProps) {
  return (
    <li>
      <Link
        id={`grammar-${point.code}`}
        href={grammarHref(languageOverride, point.code)}
        scroll={false}
        aria-current={point.code === selectedCode ? "page" : undefined}
        className="group flex min-h-12 min-w-0 items-center justify-between gap-3 rounded-md px-3 py-2.5 outline-none transition-colors hover:bg-muted/80 aria-[current=page]:bg-muted focus-visible:ring-2 focus-visible:ring-ring sm:py-2"
      >
        <div className="min-w-0 space-y-1">
          <h2
            lang={point.translationLocale ?? point.languageCode}
            className={cn(
              "break-words text-base font-medium leading-snug transition-colors group-hover:text-primary",
              (point.translationLocale ?? point.languageCode) === "ja" &&
                "font-ja"
            )}
          >
            {point.name}
          </h2>
          <p
            lang={point.languageCode}
            className={cn(
              "break-words text-lg font-medium leading-relaxed text-foreground transition-colors group-hover:text-foreground sm:text-xl",
              point.languageCode === "ja" && "font-ja"
            )}
          >
            {point.pattern}
          </p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-2">
          <GrammarProgressBadge pointId={point.id} ready={progressReady} />
          <ArrowRight
            className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
            aria-hidden="true"
          />
        </div>
      </Link>
      {!wide && selectedCode === point.code ? detail : null}
    </li>
  )
}
function FilteredGrammarRow({
  point,
  pointCode,
  languageCode,
  locale,
  ...props
}: Omit<GrammarRowProps, "point" | "progressReady"> & {
  point?: GrammarPointSummary
  pointCode: string
  languageCode: string
  locale: string
}) {
  if (point) return <GrammarRow {...props} point={point} progressReady />
  return (
    <MissingGrammarMetadata
      {...props}
      pointCode={pointCode}
      languageCode={languageCode}
      locale={locale}
    />
  )
}
function MissingGrammarMetadata({
  pointCode,
  languageCode,
  locale,
  ...props
}: Omit<GrammarRowProps, "point" | "progressReady"> & {
  pointCode: string
  languageCode: string
  locale: string
}) {
  const loader = useCallback(
    (signal: AbortSignal) =>
      getGrammarPoint(languageCode, pointCode, locale, signal),
    [languageCode, pointCode, locale]
  )
  const resource = useCatalogResource(
    `grammar-row:${languageCode}:${locale}:${pointCode}`,
    loader
  )
  return resource.data ? (
    <GrammarRow {...props} point={resource.data} progressReady />
  ) : (
    <li className="px-3 py-3">
      {resource.status === "loading" ? (
        <div role="status" className="animate-pulse space-y-2 py-0.5">
          <span className="sr-only">Đang tải mẫu câu…</span>
          <div className="h-4 w-2/5 rounded-sm bg-muted" aria-hidden="true" />
          <div className="h-5 w-3/5 rounded-sm bg-muted" aria-hidden="true" />
        </div>
      ) : resource.error?.status === 404 ? (
        <ContentUnavailable title="Mẫu câu hiện không có">
          Hãy tải lại danh sách tiến độ để xem nội dung mới nhất.
        </ContentUnavailable>
      ) : (
        <CatalogFeedback
          error={resource.error}
          onRetry={() => void resource.reload()}
        />
      )}
    </li>
  )
}
