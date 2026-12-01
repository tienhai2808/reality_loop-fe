"use client"

import { useEffect } from "react"
import { Circle, CircleCheck, CircleDot, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import {
  CatalogFeedback,
  CatalogLoading,
} from "@/features/language-foundations/components/catalog-feedback"
import type {
  WritingProgressAction,
  WritingSystemItemProgress,
} from "../api/learning-progress-schemas"
import type { ItemOperation } from "../hooks/use-writing-progress"

export function CharacterProgressActions({
  itemId,
  progress,
  operation,
  loadItem,
  onAction,
  subject = "character",
}: {
  itemId: string
  progress:
    | Pick<
        WritingSystemItemProgress,
        "status" | "completedAt" | "lastStudiedAt"
      >
    | undefined
  subject?: "character" | "grammar"
  operation: ItemOperation | undefined
  loadItem: (id: string, force?: boolean) => Promise<void>
  onAction: (id: string, action: WritingProgressAction) => Promise<void>
}) {
  useEffect(() => {
    void loadItem(itemId)
  }, [itemId, loadItem])
  const pending =
    operation?.status === "saving" || operation?.status === "reading"
  const isSaving = operation?.status === "saving"
  const status = progress?.status
  const unavailable =
    !progress || pending || operation?.requiresRead || !!operation?.error
  return (
    <section
      className="space-y-3 border-t border-border pt-4"
      aria-label="Tiến độ học"
      aria-busy={pending}
    >
      <h2 className="text-sm font-medium">Tiến độ học</h2>
      {!progress && !operation?.error ? (
        <CatalogLoading label="Đang tải tiến độ…" />
      ) : null}
      {progress ? (
        <div className="space-y-2.5 rounded-lg border border-border bg-surface-subtle p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-muted-foreground">
              Trạng thái
            </span>
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium",
                status === "Completed" &&
                  "border-success/30 bg-success-subtle text-success",
                status === "Learning" &&
                  "border-primary/20 bg-primary/10 text-primary",
                status === "NotStarted" &&
                  "border-border bg-muted text-muted-foreground"
              )}
            >
              {status === "Completed" ? (
                <CircleCheck className="size-3.5" aria-hidden="true" />
              ) : status === "Learning" ? (
                <CircleDot className="size-3.5" aria-hidden="true" />
              ) : (
                <Circle className="size-3.5" aria-hidden="true" />
              )}
              {status === "Completed"
                ? subject === "grammar"
                  ? "Đã học qua"
                  : "Đã học"
                : status === "Learning"
                  ? "Đang học"
                  : "Chưa học"}
            </span>
          </div>
          {progress.completedAt || progress.lastStudiedAt ? (
            <div className="space-y-1 border-t border-border/60 pt-2 text-xs text-muted-foreground">
              {progress.completedAt ? (
                <div className="flex items-center justify-between gap-2">
                  <span>
                    {subject === "grammar" ? "Đã học qua" : "Đã học"}
                  </span>
                  <ProgressTime value={progress.completedAt} />
                </div>
              ) : null}
              {progress.lastStudiedAt ? (
                <div className="flex items-center justify-between gap-2">
                  <span>Lần học gần nhất</span>
                  <ProgressTime value={progress.lastStudiedAt} />
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}
      <CatalogFeedback
        error={operation?.error ?? null}
        onRetry={() => void loadItem(itemId, true)}
      />
      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          disabled={unavailable}
          onClick={() => void onAction(itemId, "Study")}
        >
          {isSaving ? (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          ) : null}
          {status === "Completed"
            ? "Ghi thêm lượt học"
            : status === "Learning"
              ? "Ghi lượt học"
              : "Bắt đầu học"}
        </Button>
        {status === "Completed" ? (
          <Button
            variant="ghost"
            disabled={unavailable}
            onClick={() => void onAction(itemId, "Restart")}
          >
            {isSaving ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : null}
            Học lại
          </Button>
        ) : (
          <Button
            disabled={unavailable}
            onClick={() => void onAction(itemId, "Complete")}
          >
            {isSaving ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : null}
            {subject === "grammar" ? "Đánh dấu đã học qua" : "Đánh dấu đã học"}
          </Button>
        )}
      </div>
      <p role="status" className="text-xs leading-5 text-muted-foreground">
        {operation?.status === "saving"
          ? "Đang lưu tiến độ…"
          : operation?.status === "reading"
            ? "Đang kiểm tra tiến độ…"
            : (operation?.notice ??
              (subject === "grammar"
                ? "Bạn tự đánh dấu các mẫu ngữ pháp đã học qua."
                : "Bạn tự đánh dấu các chữ đã học."))}
      </p>
    </section>
  )
}

function ProgressTime({ value }: { value: string }) {
  return (
    <time dateTime={value}>
      {new Intl.DateTimeFormat("vi-VN", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
      }).format(new Date(value))}
    </time>
  )
}
