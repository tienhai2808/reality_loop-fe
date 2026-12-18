"use client"

import Link from "next/link"
import { useCallback } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { ArrowLeft, ArrowRight } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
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
  topicPracticeModes,
  type TopicPracticeMode,
  type TopicPracticeStatus,
} from "../model/topic-practice-modes"
import { topicPracticeStatusSchema } from "../api/learning-topic-practice-schemas"
import {
  useTopicPractice,
  topicSessionHref,
} from "../model/topic-practice-context"
import { TopicTime } from "./topic-progress"

const labels: Record<TopicPracticeStatus, string> = {
  InProgress: "Đang luyện",
  Completed: "Hoàn thành",
  Abandoned: "Kết thúc sớm",
}

const statusBadges: Record<TopicPracticeStatus, string> = {
  InProgress: "border border-primary/20 bg-primary/10 text-primary",
  Completed: "border border-success/30 bg-success-subtle text-success",
  Abandoned: "border border-border bg-surface-subtle text-muted-foreground",
}

export function TopicPracticeHistory({
  mode = "reading",
}: {
  mode?: TopicPracticeMode
}) {
  const { state: auth } = useAuth()
  const { state } = useCurrentLearningProfile()
  const search = useSearchParams()
  if (auth.status !== "authenticated" || !state.current) return null
  const profileId = search.get("profile") ?? state.current.profile.id
  return (
    <HistoryContent
      key={`${auth.user.id}:${auth.sessionId}:${profileId}:${state.current.profile.explanationLanguage}:${mode}`}
      profileId={profileId}
      mode={mode}
    />
  )
}
function HistoryContent({
  profileId,
  mode,
}: {
  profileId: string
  mode: TopicPracticeMode
}) {
  const config = topicPracticeModes[mode]
  const search = useSearchParams()
  const router = useRouter()
  const parsed = topicPracticeStatusSchema.safeParse(search.get("status"))
  const status = parsed.success ? parsed.data : undefined
  const topicCode = search.get("topic") ?? undefined
  const { revision } = useTopicPractice(profileId, mode)
  const optionsLoader = useCallback(
    (signal: AbortSignal) => config.getOptions(profileId, signal),
    [profileId, config]
  )
  const options = useCatalogResource(
    `topic-history-options:${mode}:${profileId}`,
    optionsLoader
  )
  const loader = useCallback(
    (before: string | null, signal: AbortSignal) =>
      config.list(profileId, { status, topicCode }, before, signal),
    [profileId, status, topicCode, config]
  )
  const history = useCatalogPage(
    `topic-history:${mode}:${profileId}:${status}:${topicCode}:${revision}`,
    loader
  )
  function filter(name: string, value: string) {
    const query = new URLSearchParams(search)
    query.set("profile", profileId)
    if (value && value !== "all") query.set(name, value)
    else query.delete(name)
    router.replace(`${config.historyPath}?${query}`)
  }

  const statusOptions = [
    { value: "all", label: "Tất cả trạng thái" },
    ...topicPracticeStatusSchema.options.map((value) => ({
      value,
      label: labels[value],
    })),
  ]

  const topicOptions = [
    { value: "all", label: "Tất cả chủ đề" },
    ...(topicCode &&
    !options.data?.topics.some((topic) => topic.code === topicCode)
      ? [{ value: topicCode, label: topicCode }]
      : []),
    ...(options.data?.topics.map((topic) => ({
      value: topic.code,
      label: topic.name,
    })) ?? []),
  ]

  return (
    <div className="max-w-3xl space-y-6">
      <Link
        className="inline-flex min-h-8 items-center gap-1.5 rounded-sm text-sm text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
        href="/learn/topics"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Về chủ đề học
      </Link>
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">
          Lịch sử {config.shortLabel.toLowerCase()}
        </h1>
        <p className="text-sm leading-6 text-muted-foreground">
          Tiếp tục các bài đang làm dở hoặc xem lại kết quả đã lưu.
        </p>
      </header>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-2">
          <label
            htmlFor="topic-history-status"
            className="text-sm font-medium text-foreground"
          >
            Trạng thái
          </label>
          <Select
            items={statusOptions}
            value={status ?? "all"}
            onValueChange={(val) => {
              if (val) filter("status", val)
            }}
          >
            <SelectTrigger id="topic-history-status">
              <SelectValue placeholder="Tất cả trạng thái" />
            </SelectTrigger>
            <SelectContent>
              {statusOptions.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <label
            htmlFor="topic-history-topic"
            className="text-sm font-medium text-foreground"
          >
            Chủ đề
          </label>
          <Select
            items={topicOptions}
            value={topicCode ?? "all"}
            onValueChange={(val) => {
              if (val) filter("topic", val)
            }}
            disabled={options.status === "loading"}
          >
            <SelectTrigger id="topic-history-topic">
              <SelectValue placeholder="Tất cả chủ đề" />
            </SelectTrigger>
            <SelectContent>
              {topicOptions.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <CatalogFeedback
        error={options.error}
        onRetry={() => void options.reload()}
      />
      {history.status === "loading" ? (
        <CatalogLoading label="Đang tải lịch sử…" />
      ) : null}
      <CatalogFeedback
        error={history.error}
        onRetry={() =>
          void (history.data?.nextCursor && history.error?.status !== 400
            ? history.loadMore()
            : history.reload())
        }
      />
      {history.status === "ready" && !history.data.items.length ? (
        <ContentUnavailable title="Chưa có bài luyện">
          Các bài đã lưu sẽ xuất hiện tại đây.
        </ContentUnavailable>
      ) : null}
      {history.data && history.error?.status !== 404 ? (
        <ul className="divide-y divide-border border-y border-border">
          {history.data.items.map((session) => (
            <li
              key={session.id}
              className="flex flex-wrap items-center justify-between gap-3 py-4"
            >
              <div className="min-w-0 space-y-1.5 text-sm">
                <h2 className="break-words text-base font-medium text-foreground">
                  {options.data?.topics.find(
                    (topic) => topic.id === session.learningTopicId
                  )?.name ??
                    (options.status === "ready"
                      ? "Chủ đề hiện không được xuất bản"
                      : `Chủ đề · ${session.learningTopicId}`)}
                </h2>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={cn(
                      "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
                      statusBadges[session.status]
                    )}
                  >
                    {labels[session.status]}
                  </span>
                  {session.accuracyPercentage !== null ? (
                    <span
                      className={cn(
                        "inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold tabular-nums",
                        session.accuracyPercentage >= 80
                          ? "border border-success/30 bg-success-subtle text-success"
                          : session.accuracyPercentage >= 50
                            ? "border border-warning/30 bg-warning-subtle text-warning"
                            : "border border-destructive/30 bg-destructive-subtle text-destructive"
                      )}
                    >
                      {session.accuracyPercentage}% chính xác
                    </span>
                  ) : null}
                  <span className="text-xs text-muted-foreground">·</span>
                  <span className="text-xs font-medium text-foreground">
                    {session.answeredCount}/{session.questionCount} câu đã trả
                    lời · {session.correctCount} đúng
                  </span>
                </div>
                <p className="text-xs text-muted-foreground">
                  <TopicTime value={session.createdAt} />
                  {session.endedAt ? (
                    <>
                      {" · Kết thúc "}
                      <TopicTime value={session.endedAt} />
                    </>
                  ) : null}
                </p>
              </div>
              <Link
                className={buttonVariants({
                  variant:
                    session.status === "InProgress" ? "default" : "outline",
                  size: "sm",
                })}
                href={topicSessionHref(profileId, session.id, mode)}
              >
                <span>
                  {session.status === "InProgress" ? "Tiếp tục" : "Xem kết quả"}
                </span>
                <ArrowRight className="size-3.5 shrink-0" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
      {history.data?.nextCursor && !history.error ? (
        <Button
          variant="outline"
          disabled={history.loadingMore}
          onClick={() => void history.loadMore()}
        >
          {history.loadingMore ? "Đang tải…" : "Xem thêm bài"}
        </Button>
      ) : null}
    </div>
  )
}
