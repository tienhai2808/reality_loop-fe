"use client"

import Link from "next/link"
import { useCallback } from "react"
import { BookText, History, Play } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button, buttonVariants } from "@/components/ui/button"
import { useCurrentLearningProfile } from "@/features/learning-profile/hooks/use-current-learning-profile"
import {
  useCatalogPage,
  useCatalogResource,
} from "@/features/language-foundations/hooks/use-catalog"
import {
  CatalogFeedback,
  CatalogLoading,
} from "@/features/language-foundations/components/catalog-feedback"
import { TopicStatistics } from "@/features/learning-topics/components/topic-progress"
import {
  getReadingProgressSummary,
  listReadingProgress,
  getReadingPassageProgress,
} from "../api/reading-practice-api"
import type {
  ReadingPassageProgress,
  ReadingProgressSummary,
} from "../api/reading-practice-schemas"
import {
  useReadingPractice,
  readingHistoryHref,
} from "../model/reading-practice-context"
import { readingMessages as messages } from "../messages"

export function ReadingRowBadge({
  value,
  loading = false,
  hasMore = false,
}: {
  value?: ReadingPassageProgress
  loading?: boolean
  hasMore?: boolean
}) {
  if (!value) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-border/70 bg-surface-subtle px-2.5 py-0.5 text-[11px] text-muted-foreground">
        <BookText className="size-3 shrink-0" aria-hidden="true" />
        <span>{loading || hasMore ? "…" : "Chưa luyện"}</span>
      </span>
    )
  }

  const hasAccuracy = value.accuracyPercentage !== null
  const badgeTone =
    hasAccuracy && (value.accuracyPercentage ?? 0) >= 80
      ? "border-success/30 bg-success-subtle text-success"
      : value.completedSessionCount > 0
        ? "border-primary/20 bg-primary/10 text-primary"
        : "border-border/80 bg-surface-subtle text-muted-foreground"

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium tabular-nums",
        badgeTone
      )}
    >
      <BookText className="size-3 shrink-0" aria-hidden="true" />
      <span>
        {hasAccuracy
          ? `${value.accuracyPercentage}% (${value.completedSessionCount} bài)`
          : value.completedSessionCount > 0
            ? `${value.completedSessionCount} bài`
            : "Chưa luyện"}
      </span>
    </span>
  )
}

export function ReadingProgressSummaryView({
  value,
}: {
  value: ReadingProgressSummary
}) {
  const ratio =
    value.totalPassageCount > 0
      ? Math.round(
          (value.practicedPassageCount / value.totalPassageCount) * 100
        )
      : 0

  return (
    <div className="space-y-3">
      <div
        role="progressbar"
        aria-label={messages.practice.summary}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={ratio}
        className="h-1.5 overflow-hidden rounded-full bg-muted"
      >
        <div
          className="h-full rounded-full bg-primary transition-[width] duration-300 ease-out motion-reduce:transition-none"
          style={{ width: `${ratio}%` }}
        />
      </div>
      <p className="text-xs text-muted-foreground">
        {messages.practice.passages(
          value.practicedPassageCount,
          value.totalPassageCount
        )}
      </p>
      <TopicStatistics value={value} />
      {value.completedSessionCount === 0 ? (
        <p className="text-xs text-muted-foreground">
          {messages.practice.progressEmpty}
        </p>
      ) : null}
    </div>
  )
}
export function ReadingProgressOverview({ profileId }: { profileId: string }) {
  const { revision } = useReadingPractice(profileId)
  const loader = useCallback(
    (signal: AbortSignal) => getReadingProgressSummary(profileId, signal),
    [profileId]
  )
  const summary = useCatalogResource(
    `reading-summary:${profileId}:${revision}`,
    loader
  )
  return (
    <section
      className="flex flex-col justify-between space-y-3 rounded-lg border border-border bg-surface-subtle/60 p-4"
      aria-label={messages.practice.summary}
    >
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="inline-flex items-center gap-2 text-base font-semibold">
            <BookText className="size-4 text-primary" aria-hidden="true" />
            <span>{messages.practice.summary}</span>
          </h2>
          {summary.data ? (
            <span className="text-xs font-semibold tabular-nums text-muted-foreground">
              {summary.data.practicedPassageCount}/
              {summary.data.totalPassageCount} bài
            </span>
          ) : null}
        </div>
        {summary.status === "loading" ? (
          <CatalogLoading label={messages.practice.loadingProgress} />
        ) : null}
        <CatalogFeedback
          error={summary.error}
          onRetry={() => void summary.reload()}
        />
        {summary.data ? (
          <ReadingProgressSummaryView value={summary.data} />
        ) : null}
      </div>
      <div>
        <Link
          href={readingHistoryHref(profileId)}
          className={buttonVariants({ variant: "outline", size: "sm" })}
        >
          <History
            className="size-4 shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
          <span>{messages.practice.history}</span>
        </Link>
      </div>
    </section>
  )
}
export function useReadingProgressPage(profileId: string) {
  const { revision } = useReadingPractice(profileId)
  const loader = useCallback(
    async (after: string | null, signal: AbortSignal) => {
      const page = await listReadingProgress(profileId, after, signal)
      return {
        ...page,
        items: page.items.map((item) => ({
          ...item,
          id: item.readingPassageId,
        })),
      }
    },
    [profileId]
  )
  return useCatalogPage(`reading-progress:${profileId}:${revision}:20`, loader)
}
export function ReadingPassageStatistics({
  profileId,
  passageId,
  offerPractice = false,
}: {
  profileId: string
  passageId: string
  offerPractice?: boolean
}) {
  const { revision } = useReadingPractice(profileId)
  const { state } = useCurrentLearningProfile()
  const loader = useCallback(
    (signal: AbortSignal) =>
      getReadingPassageProgress(profileId, passageId, signal),
    [profileId, passageId]
  )
  const progress = useCatalogResource(
    `reading-progress-detail:${profileId}:${passageId}:${revision}`,
    loader
  )
  return (
    <section className="space-y-3" aria-label={messages.practice.summary}>
      {progress.status === "loading" ? (
        <CatalogLoading label={messages.practice.loadingProgress} />
      ) : null}
      <CatalogFeedback
        error={progress.error}
        onRetry={() => void progress.reload()}
      />
      {progress.data ? (
        <>
          <TopicStatistics value={progress.data} />
          {!progress.data.isAvailable ? (
            <p className="text-sm leading-7 text-muted-foreground">
              {messages.practice.unavailable}
            </p>
          ) : null}
          {offerPractice &&
          progress.data.isAvailable &&
          state.current?.profile.id === profileId ? (
            <div>
              <Link
                href={`/learn/reading/${encodeURIComponent(progress.data.passageCode)}`}
                className={buttonVariants({ variant: "default", size: "sm" })}
              >
                <Play className="size-4 shrink-0" aria-hidden="true" />
                <span>{messages.practice.again}</span>
              </Link>
            </div>
          ) : null}
        </>
      ) : null}
    </section>
  )
}
export function ReadingProgressRemainder({
  profileId,
  page,
  catalogIds,
}: {
  profileId: string
  page: ReturnType<typeof useReadingProgressPage>
  catalogIds: string[]
}) {
  const remaining =
    page.data?.items.filter(
      (item) => !catalogIds.includes(item.readingPassageId)
    ) ?? []

  return (
    <div className="space-y-3">
      {page.status === "loading" ? (
        <CatalogLoading label={messages.practice.loadingProgress} />
      ) : null}
      <CatalogFeedback
        error={page.error}
        onRetry={() =>
          void (page.data?.nextCursor && page.error?.status !== 400
            ? page.loadMore()
            : page.reload())
        }
      />
      {remaining.map((item) => (
        <section
          key={item.readingPassageId}
          className="space-y-2.5 rounded-lg border border-border bg-surface-subtle/40 p-4"
        >
          <h2 className="text-sm font-semibold">{item.passageCode}</h2>
          {!item.isAvailable ? (
            <p className="text-xs text-muted-foreground">
              {messages.practice.unavailablePassage}
            </p>
          ) : null}
          <TopicStatistics value={item} />
          <Link
            href={readingHistoryHref(profileId, item.passageCode)}
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            <History
              className="size-4 shrink-0 text-muted-foreground"
              aria-hidden="true"
            />
            <span>{messages.practice.history}</span>
          </Link>
        </section>
      ))}
      {page.data?.nextCursor && !page.error ? (
        <Button
          variant="outline"
          disabled={page.loadingMore}
          onClick={() => void page.loadMore()}
        >
          {page.loadingMore
            ? messages.loadingMore
            : messages.practice.loadProgress}
        </Button>
      ) : null}
    </div>
  )
}
