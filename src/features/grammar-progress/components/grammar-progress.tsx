"use client"

import { useCallback, useEffect, useRef } from "react"
import { Circle, CircleCheck, CircleDot } from "lucide-react"
import { cn } from "@/lib/utils"
import { CharacterProgressActions } from "@/features/learning-progress/components/character-progress-actions"
import {
  CatalogFeedback,
  CatalogLoading,
} from "@/features/language-foundations/components/catalog-feedback"
import { useCatalogPage } from "@/features/language-foundations/hooks/use-catalog"
import {
  normalizeFoundationsError,
  type FoundationsError,
} from "@/features/language-foundations/api/language-foundations-errors"
import { listGrammarProgress } from "../api/grammar-progress-api"
import { type GrammarProgressStatus } from "../api/grammar-progress-schemas"
import { useGrammarProgress } from "../model/grammar-progress-context"

export const grammarStatusLabels = {
  NotStarted: "Chưa học",
  Learning: "Đang học",
  Completed: "Đã học qua",
}
export function GrammarProgressActions({ pointId }: { pointId: string }) {
  const progress = useGrammarProgress()
  const read = progress?.loadItem
  const loadItem = useCallback(
    (id: string) => (read ? read(id, true) : Promise.resolve()),
    [read]
  )
  if (!progress) return null
  return (
    <CharacterProgressActions
      itemId={pointId}
      subject="grammar"
      progress={progress.entries.get(pointId)}
      operation={progress.operations.get(pointId)}
      loadItem={loadItem}
      onAction={progress.record}
    />
  )
}
export function GrammarProgressBadge({
  pointId,
  ready,
}: {
  pointId: string
  ready: boolean
}) {
  const progress = useGrammarProgress()
  const entry = progress?.entries.get(pointId)
  const load = progress?.loadItem
  useEffect(() => {
    if (ready && !entry) void load?.(pointId)
  }, [ready, entry, load, pointId])
  if (!progress) return null
  const status = entry?.status
  if (!status) {
    const hasError = !!progress.operations.get(pointId)?.error
    if (hasError) {
      return (
        <span
          title="Chưa tải được tiến độ"
          className="inline-flex items-center gap-1 rounded-full border border-border bg-surface-subtle px-2 py-0.5 text-[11px] font-medium text-muted-foreground"
        >
          Chưa rõ tiến độ
        </span>
      )
    }
    return (
      <span className="inline-flex h-5 w-16 animate-pulse rounded-full bg-muted">
        <span className="sr-only">Đang tải tiến độ…</span>
      </span>
    )
  }
  const Icon =
    status === "Completed"
      ? CircleCheck
      : status === "Learning"
        ? CircleDot
        : Circle
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium",
        status === "Completed" &&
          "border-success/30 bg-success-subtle text-success",
        status === "Learning" && "border-primary/20 bg-primary/10 text-primary",
        status === "NotStarted" &&
          "border-border/80 bg-surface-subtle text-muted-foreground"
      )}
    >
      <Icon className="size-3 shrink-0" aria-hidden="true" />
      <span>{grammarStatusLabels[status]}</span>
    </span>
  )
}
export function GrammarProgressSummaryView() {
  const context = useGrammarProgress()
  if (!context) return null
  const resource = context.summary
  return (
    <section
      className="space-y-2.5 rounded-lg border border-border bg-surface-subtle/60 p-4"
      aria-label="Tiến độ ngữ pháp"
    >
      {resource.status === "loading" ? (
        <CatalogLoading label="Đang tải tổng quan tiến độ…" />
      ) : null}
      <CatalogFeedback
        error={resource.error}
        onRetry={() => void resource.reload()}
      />
      {resource.data ? (
        <>
          <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
            <span className="font-medium text-foreground">
              {resource.data.completedPoints}/{resource.data.totalPoints} mẫu đã
              học qua
            </span>
            <span className="text-xs font-semibold tabular-nums text-muted-foreground">
              {resource.data.completionPercentage}%
            </span>
          </div>
          <div
            role="progressbar"
            aria-label="Mẫu ngữ pháp đã học qua"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={resource.data.completionPercentage}
            className="h-1.5 overflow-hidden rounded-full bg-muted"
          >
            <div
              className="h-full rounded-full bg-primary transition-[width] duration-300 ease-out motion-reduce:transition-none"
              style={{ width: `${resource.data.completionPercentage}%` }}
            />
          </div>
          <p className="text-xs leading-5 text-muted-foreground">
            {resource.data.notStartedPoints} chưa học ·{" "}
            {resource.data.learningPoints} đang học ·{" "}
            {resource.data.completedPoints} đã học qua
          </p>
          {resource.data.totalPoints === 0 ? (
            <p className="text-sm text-muted-foreground">
              Chưa có mẫu ngữ pháp được xuất bản cho ngôn ngữ này.
            </p>
          ) : null}
        </>
      ) : null}
    </section>
  )
}
export function useGrammarProgressPage(
  status: GrammarProgressStatus | undefined
) {
  const context = useGrammarProgress()
  const profileId = context?.profileId
  const accept = context?.acceptPage
  const failure = useRef<FoundationsError | null>(null)
  const loader = useCallback(
    async (after: string | null, signal: AbortSignal) => {
      if (!profileId) return { items: [], nextCursor: null }
      if (failure.current?.retryAt && failure.current.retryAt > Date.now())
        throw failure.current
      try {
        const page = await listGrammarProgress(profileId, status, after, signal)
        if (!signal.aborted) {
          accept?.(page.items)
          failure.current = null
        }
        return {
          ...page,
          items: page.items.map((value) => ({
            ...value,
            id: value.grammarPointId,
          })),
        }
      } catch (error) {
        if (!signal.aborted) failure.current = normalizeFoundationsError(error)
        throw error
      }
    },
    [profileId, status, accept]
  )
  return useCatalogPage(
    `grammar-progress:${profileId}:${status ?? "all"}:${context?.revision ?? 0}`,
    loader
  )
}
