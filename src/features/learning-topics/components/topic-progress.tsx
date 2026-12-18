"use client"

import { useCallback } from "react"
import Link from "next/link"
import { BookOpenText, Headphones, History, Play } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button, buttonVariants } from "@/components/ui/button"
import { useCurrentLearningProfile } from "@/features/learning-profile/hooks/use-current-learning-profile"
import {
  CatalogFeedback,
  CatalogLoading,
} from "@/features/language-foundations/components/catalog-feedback"
import {
  useCatalogResource,
  useCatalogPage,
} from "@/features/language-foundations/hooks/use-catalog"
import {
  topicPracticeModes,
  topicSetupHref,
  type TopicPracticeMode,
  type TopicPracticeProgress,
} from "../model/topic-practice-modes"
import type { LearningTopicProgress } from "../api/learning-topic-practice-schemas"
import {
  useTopicPractice,
  topicHistoryHref,
} from "../model/topic-practice-context"

export function TopicRowBadge({
  mode,
  value,
}: {
  mode: TopicPracticeMode
  value?: TopicPracticeProgress
}) {
  const Icon = mode === "listening" ? Headphones : BookOpenText
  const label = mode === "listening" ? "Nghe" : "Đọc"
  if (!value) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-border/70 bg-surface-subtle px-2.5 py-0.5 text-[11px] text-muted-foreground">
        <Icon className="size-3 shrink-0" aria-hidden="true" />
        <span>{label}: …</span>
      </span>
    )
  }
  const hasAccuracy = value.accuracyPercentage !== null
  const listeningCount =
    "availableQuestionCount" in value ? value.availableQuestionCount : null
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
      <Icon className="size-3 shrink-0" aria-hidden="true" />
      <span>
        {label}:{" "}
        {hasAccuracy
          ? `${value.accuracyPercentage}% (${value.completedSessionCount} bài)`
          : value.completedSessionCount > 0
            ? `${value.completedSessionCount} bài`
            : listeningCount !== null
              ? value.isAvailable
                ? `${listeningCount} câu`
                : "Chưa đủ câu"
              : "Chưa luyện"}
      </span>
    </span>
  )
}

export function TopicStatistics({
  value,
}: {
  value: Pick<
    LearningTopicProgress,
    | "completedSessionCount"
    | "answeredQuestionCount"
    | "correctAnswerCount"
    | "incorrectAnswerCount"
    | "accuracyPercentage"
    | "lastPracticedAt"
  >
}) {
  return (
    <div className="space-y-1 text-xs leading-6 text-muted-foreground">
      <p>
        <span className="font-medium text-foreground">
          {value.completedSessionCount} bài hoàn thành
        </span>{" "}
        · {value.answeredQuestionCount} câu đã trả lời
      </p>
      <p>
        {value.correctAnswerCount} đúng · {value.incorrectAnswerCount} chưa đúng
        ·{" "}
        {value.accuracyPercentage === null
          ? "Chưa có độ chính xác"
          : `${value.accuracyPercentage}% chính xác`}
      </p>
      {value.lastPracticedAt ? (
        <p>
          Lần luyện gần nhất <TopicTime value={value.lastPracticedAt} />
        </p>
      ) : null}
    </div>
  )
}
export function TopicTime({ value }: { value: string }) {
  return (
    <time dateTime={value}>
      {new Intl.DateTimeFormat("vi-VN", {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(new Date(value))}
    </time>
  )
}
export function TopicProgressOverview({
  profileId,
  mode = "reading",
}: {
  profileId: string
  mode?: TopicPracticeMode
}) {
  const config = topicPracticeModes[mode]
  const Icon = mode === "listening" ? Headphones : BookOpenText
  const { revision } = useTopicPractice(profileId, mode)
  const loader = useCallback(
    (signal: AbortSignal) => config.summary(profileId, signal),
    [profileId, config]
  )
  const summary = useCatalogResource(
    `topic-summary:${mode}:${profileId}:${revision}`,
    loader
  )
  const ratio =
    summary.data && summary.data.totalTopicCount > 0
      ? Math.round(
          (summary.data.practicedTopicCount / summary.data.totalTopicCount) *
            100
        )
      : 0

  return (
    <section
      className="flex flex-col justify-between space-y-3 rounded-lg border border-border bg-surface-subtle/60 p-4"
      aria-label={`Thống kê ${config.shortLabel.toLowerCase()}`}
    >
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="inline-flex items-center gap-2 text-base font-semibold">
            <Icon className="size-4 text-primary" aria-hidden="true" />
            <span>{config.shortLabel}</span>
          </h2>
          {summary.data ? (
            <span className="text-xs font-semibold tabular-nums text-muted-foreground">
              {summary.data.practicedTopicCount}/{summary.data.totalTopicCount}{" "}
              chủ đề
            </span>
          ) : null}
        </div>
        {summary.status === "loading" ? (
          <CatalogLoading label="Đang tải thống kê…" />
        ) : null}
        <CatalogFeedback
          error={summary.error}
          onRetry={() => void summary.reload()}
        />
        {summary.data ? (
          <>
            <div
              role="progressbar"
              aria-label={`Chủ đề đã ${config.shortLabel.toLowerCase()}`}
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
            <TopicStatistics value={summary.data} />
            {summary.data.completedSessionCount === 0 ? (
              <p className="text-xs text-muted-foreground">
                Chưa có bài {mode === "listening" ? "nghe" : "đọc"} hoàn thành.
              </p>
            ) : null}
          </>
        ) : null}
      </div>
      <div>
        <Link
          className={buttonVariants({ variant: "outline", size: "sm" })}
          href={topicHistoryHref(profileId, undefined, mode)}
        >
          <History
            className="size-4 shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
          <span>Lịch sử {config.shortLabel.toLowerCase()}</span>
        </Link>
      </div>
    </section>
  )
}
export function useTopicProgressPage(
  profileId: string | null,
  mode: TopicPracticeMode = "reading"
) {
  const config = topicPracticeModes[mode]
  const { revision } = useTopicPractice(profileId, mode)
  const loader = useCallback(
    async (after: string | null, signal: AbortSignal) => {
      if (!profileId) return { items: [], nextCursor: null }
      const page = await config.progress(profileId, after, signal)
      return {
        ...page,
        items: page.items.map((item) => ({
          ...item,
          id: item.learningTopicId,
        })),
      }
    },
    [profileId, config]
  )
  return useCatalogPage(
    `topic-progress:${mode}:${profileId}:${revision}`,
    loader
  )
}
export function TopicProgressDetail({
  profileId,
  topicId,
  sessionLinks = false,
  mode = "reading",
}: {
  profileId: string
  topicId: string
  sessionLinks?: boolean
  mode?: TopicPracticeMode
}) {
  const config = topicPracticeModes[mode]
  const { state } = useCurrentLearningProfile()
  const { revision } = useTopicPractice(profileId, mode)
  const loader = useCallback(
    (signal: AbortSignal) => config.progressDetail(profileId, topicId, signal),
    [profileId, topicId, config]
  )
  const progress = useCatalogResource(
    `topic-progress-detail:${mode}:${profileId}:${topicId}:${revision}`,
    loader
  )
  return (
    <div className="space-y-3">
      {progress.status === "loading" ? (
        <CatalogLoading label="Đang tải thống kê chủ đề…" />
      ) : null}
      <CatalogFeedback
        error={progress.error}
        onRetry={() => void progress.reload()}
      />
      {progress.data ? (
        <>
          <TopicStatistics value={progress.data} />
          {"availableQuestionCount" in progress.data ? (
            <p className="text-xs text-muted-foreground">
              {progress.data.availableQuestionCount} câu nghe phù hợp ·{" "}
              {progress.data.isAvailable
                ? "Có thể luyện nghe"
                : "Chưa có bài nghe mới"}
            </p>
          ) : null}
          {!progress.data.isAvailable ? (
            <p className="text-sm text-muted-foreground">
              Chủ đề hiện không có để tạo bài luyện mới.
            </p>
          ) : null}
          {sessionLinks &&
          progress.data.isAvailable &&
          state.current?.profile.id === profileId ? (
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <Link
                className={buttonVariants({ variant: "default", size: "sm" })}
                href={topicSetupHref(progress.data.topicCode, mode)}
              >
                <Play className="size-4 shrink-0" aria-hidden="true" />
                <span>Luyện bài mới</span>
              </Link>
              <Link
                className={buttonVariants({ variant: "outline", size: "sm" })}
                href={`/learn/topics/${encodeURIComponent(progress.data.topicCode)}`}
              >
                Về chủ đề
              </Link>
            </div>
          ) : null}
        </>
      ) : null}
    </div>
  )
}
export function TopicProgressPagination({
  page,
}: {
  page: ReturnType<typeof useTopicProgressPage>
}) {
  return (
    <div className="space-y-3">
      {page.status === "loading" ? (
        <CatalogLoading label="Đang tải thống kê các chủ đề…" />
      ) : null}
      <CatalogFeedback
        error={page.error}
        onRetry={() =>
          void (page.data?.nextCursor && page.error?.status !== 400
            ? page.loadMore()
            : page.reload())
        }
      />
      {page.data?.nextCursor && !page.error ? (
        <Button
          variant="outline"
          disabled={page.loadingMore}
          onClick={() => void page.loadMore()}
        >
          {page.loadingMore ? "Đang tải…" : "Xem thêm thống kê"}
        </Button>
      ) : null}
    </div>
  )
}

export function TopicProgressRemainder({
  profileId,
  page,
  catalogIds,
  mode = "reading",
}: {
  profileId: string
  page: ReturnType<typeof useTopicProgressPage>
  catalogIds: string[]
  mode?: TopicPracticeMode
}) {
  const config = topicPracticeModes[mode]
  const remaining =
    page.data?.items.filter((item) => !catalogIds.includes(item.learningTopicId)) ??
    []
  return (
    <section
      aria-label={`Thống kê bổ sung · ${config.shortLabel}`}
      className="space-y-3"
    >
      <TopicProgressPagination page={page} />
      {remaining.map((item) => (
        <div
          key={item.learningTopicId}
          className="space-y-2.5 rounded-lg border border-border bg-surface-subtle/40 p-4"
        >
          <h2 className="text-sm font-semibold">
            {config.shortLabel} ·{" "}
            {item.isAvailable
              ? item.topicCode
              : `Chủ đề hiện không có bài mới · ${item.topicCode}`}
          </h2>
          <TopicStatistics value={item} />
          {"availableQuestionCount" in item ? (
            <p className="text-xs text-muted-foreground">
              {item.availableQuestionCount} câu nghe phù hợp ·{" "}
              {item.isAvailable
                ? "Có thể luyện nghe"
                : "Chưa có bài nghe mới"}
            </p>
          ) : null}
          <Link
            className={buttonVariants({ variant: "outline", size: "sm" })}
            href={topicHistoryHref(profileId, item.topicCode, mode)}
          >
            <History
              className="size-4 shrink-0 text-muted-foreground"
              aria-hidden="true"
            />
            <span>Xem lịch sử</span>
          </Link>
        </div>
      ))}
    </section>
  )
}
