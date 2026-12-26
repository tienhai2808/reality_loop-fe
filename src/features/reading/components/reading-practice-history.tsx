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
import { useCatalogPage } from "@/features/language-foundations/hooks/use-catalog"
import {
  CatalogFeedback,
  CatalogLoading,
  ContentUnavailable,
} from "@/features/language-foundations/components/catalog-feedback"
import { TopicTime } from "@/features/learning-topics/components/topic-progress"
import { listReadingPractice } from "../api/reading-practice-api"
import {
  readingPracticeStatusSchema,
  type ReadingPracticeStatus,
} from "../api/reading-practice-schemas"
import { useReadingPracticeOptions } from "../hooks/use-reading-practice-options"
import {
  readingSessionHref,
  useReadingPractice,
} from "../model/reading-practice-context"
import { readingMessages as messages } from "../messages"

export const readingStatusLabels: Record<ReadingPracticeStatus, string> = {
  InProgress: messages.practice.inProgress,
  Completed: messages.practice.completed,
  Abandoned: messages.practice.abandoned,
}

const statusBadges: Record<ReadingPracticeStatus, string> = {
  InProgress: "border border-primary/20 bg-primary/10 text-primary",
  Completed: "border border-success/30 bg-success-subtle text-success",
  Abandoned: "border border-border bg-surface-subtle text-muted-foreground",
}
export function ReadingPracticeHistory() {
  const { state: auth } = useAuth()
  const { state } = useCurrentLearningProfile()
  const search = useSearchParams()
  const profileId = search.get("profile") ?? state.current?.profile.id
  if (auth.status !== "authenticated" || !profileId) return null
  return (
    <History
      key={`${auth.user.id}:${auth.sessionId}:${profileId}:${state.current?.profile.id}:${state.current?.profile.version}`}
      profileId={profileId}
    />
  )
}
function History({ profileId }: { profileId: string }) {
  const search = useSearchParams()
  const router = useRouter()
  const parsed = readingPracticeStatusSchema.safeParse(search.get("status"))
  const status = parsed.success ? parsed.data : undefined
  const passageCode = search.get("passageCode") ?? undefined
  const { revision } = useReadingPractice(profileId)
  const options = useReadingPracticeOptions(profileId)
  const loader = useCallback(
    (before: string | null, signal: AbortSignal) =>
      listReadingPractice(profileId, { status, passageCode }, before, signal),
    [profileId, status, passageCode]
  )
  const history = useCatalogPage(
    `reading-history:${profileId}:${status}:${passageCode}:${revision}:20`,
    loader
  )
  const passages = new Map(
    options.data?.items.map((item) => [item.code, item.title])
  )
  for (const item of history.data?.items ?? [])
    if (!passages.has(item.passageCode))
      passages.set(item.passageCode, item.title)
  if (passageCode && !passages.has(passageCode))
    passages.set(passageCode, passageCode)
  function filter(key: string, value: string) {
    const query = new URLSearchParams(search)
    query.set("profile", profileId)
    if (value) query.set(key, value)
    else query.delete(key)
    router.replace(`/learn/reading/history?${query}`)
  }
  const statusOptions = [
    { value: "all", label: messages.practice.allStatuses },
    ...readingPracticeStatusSchema.options.map((value) => ({
      value,
      label: readingStatusLabels[value],
    })),
  ]
  const passageOptions = [
    { value: "all", label: messages.practice.allPassages },
    ...[...passages].map(([code, title]) => ({
      value: code,
      label: title,
    })),
  ]

  return (
    <div className="max-w-3xl space-y-6">
      <Link
        className="inline-flex min-h-8 items-center gap-1.5 rounded-sm text-sm text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
        href="/learn/reading"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        <span>{messages.backToCatalog}</span>
      </Link>
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">
          {messages.practice.history}
        </h1>
        <p className="text-sm leading-6 text-muted-foreground">
          Tiếp tục các bài đọc đang làm dở hoặc xem lại kết quả đã lưu.
        </p>
      </header>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-2">
          <label
            htmlFor="reading-history-status"
            className="text-sm font-medium text-foreground"
          >
            {messages.practice.status}
          </label>
          <Select
            items={statusOptions}
            value={status ?? "all"}
            onValueChange={(value) => {
              if (value) filter("status", value === "all" ? "" : value)
            }}
          >
            <SelectTrigger id="reading-history-status">
              <SelectValue placeholder={messages.practice.allStatuses} />
            </SelectTrigger>
            <SelectContent>
              {statusOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <label
            htmlFor="reading-history-passage"
            className="text-sm font-medium text-foreground"
          >
            {messages.practice.passage}
          </label>
          <Select
            items={passageOptions}
            value={passageCode ?? "all"}
            onValueChange={(value) => {
              if (value) filter("passageCode", value === "all" ? "" : value)
            }}
            disabled={options.status === "loading"}
          >
            <SelectTrigger id="reading-history-passage">
              <SelectValue placeholder={messages.practice.allPassages} />
            </SelectTrigger>
            <SelectContent>
              {passageOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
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
      {options.data?.nextCursor ? (
        <Button
          variant="outline"
          size="sm"
          disabled={options.loadingMore}
          onClick={() => void options.loadMore()}
        >
          {options.loadingMore
            ? messages.loadingMore
            : messages.practice.loadOptions}
        </Button>
      ) : null}
      {history.status === "loading" ? (
        <CatalogLoading label={messages.practice.loadingHistory} />
      ) : null}
      <CatalogFeedback
        error={history.error}
        onRetry={() =>
          void (history.data?.nextCursor && history.error?.status !== 400
            ? history.loadMore()
            : history.reload())
        }
      />
      {history.status === "ready" && history.data.items.length === 0 ? (
        <ContentUnavailable title={messages.practice.historyEmpty}>
          Các bài luyện đọc đã lưu sẽ xuất hiện tại đây.
        </ContentUnavailable>
      ) : null}
      {history.data?.items.length ? (
        <ul className="divide-y divide-border border-y border-border">
          {history.data.items.map((session) => (
            <li
              key={session.id}
              className="flex flex-wrap items-center justify-between gap-3 py-4"
            >
              <div className="min-w-0 space-y-1.5 text-sm">
                <h2 className="break-words text-base font-medium text-foreground">
                  {session.title}
                </h2>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={cn(
                      "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
                      statusBadges[session.status]
                    )}
                  >
                    {readingStatusLabels[session.status]}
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
                      {messages.practice.accuracy(session.accuracyPercentage)}
                    </span>
                  ) : null}
                  <span className="text-xs text-muted-foreground">·</span>
                  <span className="text-xs font-medium text-foreground">
                    {messages.practice.answered(
                      session.answeredCount,
                      session.questionCount
                    )}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground">
                  {messages.practice.savedAt}{" "}
                  <TopicTime value={session.updatedAt} />
                  {session.endedAt ? (
                    <>
                      {` · ${messages.practice.finishedAt} `}
                      <TopicTime value={session.endedAt} />
                    </>
                  ) : null}
                </p>
              </div>
              <Link
                href={readingSessionHref(profileId, session.id)}
                className={buttonVariants({
                  variant:
                    session.status === "InProgress" ? "default" : "outline",
                  size: "sm",
                })}
              >
                <span>
                  {session.status === "InProgress"
                    ? messages.practice.resume
                    : messages.practice.results}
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
          {history.loadingMore
            ? messages.loadingMore
            : messages.practice.loadHistory}
        </Button>
      ) : null}
    </div>
  )
}
