"use client"

import Link from "next/link"
import { useEffect, useRef } from "react"
import { CircleAlert, CircleCheck, Play } from "lucide-react"
import { Button, buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import type {
  TopicQuestion,
  TopicPracticeCheckResponse,
} from "../api/learning-topics-schemas"

export function LearningTopicResults({
  questions,
  result,
  language,
  backHref,
  onAgain,
  disabled,
}: {
  questions: TopicQuestion[]
  result: TopicPracticeCheckResponse
  language: string
  backHref?: string
  onAgain: () => void
  disabled: boolean
}) {
  const heading = useRef<HTMLHeadingElement | null>(null)
  useEffect(() => {
    heading.current?.focus()
  }, [])
  const results = new Map(result.items.map((item) => [item.itemId, item]))
  const incorrectCount = Math.max(0, result.questionCount - result.correctCount)

  return (
    <section className="space-y-6">
      <header className="space-y-4">
        <h2
          ref={heading}
          tabIndex={-1}
          className="rounded-sm text-2xl font-semibold tracking-tight outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Kết quả bài luyện
        </h2>
        <div className="grid grid-cols-3 gap-3 rounded-lg border border-border bg-surface-subtle/60 p-4">
          <div>
            <span className="block text-xs text-muted-foreground">Đúng</span>
            <span className="mt-0.5 block text-lg font-semibold tabular-nums text-success">
              {result.correctCount}/{result.questionCount}
            </span>
          </div>
          <div>
            <span className="block text-xs text-muted-foreground">
              Chưa đúng
            </span>
            <span className="mt-0.5 block text-lg font-semibold tabular-nums text-foreground">
              {incorrectCount}
            </span>
          </div>
          <div>
            <span className="block text-xs text-muted-foreground">
              Độ chính xác
            </span>
            <span className="mt-0.5 block text-lg font-semibold tabular-nums text-foreground">
              {result.accuracyPercentage}%
            </span>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Button size="sm" disabled={disabled} onClick={onAgain}>
            <Play className="size-4 shrink-0" aria-hidden="true" />
            <span>Luyện bài mới</span>
          </Button>
          {backHref ? (
            <Link
              href={backHref}
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              Về chủ đề
            </Link>
          ) : null}
        </div>
      </header>

      <div className="space-y-2">
        <h3 className="text-base font-semibold">Xem lại đáp án</h3>
        <ol className="divide-y divide-border border-y border-border">
          {questions.map((question, index) => {
            const item = results.get(question.itemId)
            return item ? (
              <li key={item.itemId} className="space-y-3 py-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-sm font-medium text-muted-foreground">
                    Câu {index + 1}
                  </h4>
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium",
                      item.isCorrect
                        ? "border-success/30 bg-success-subtle text-success"
                        : "border-warning/30 bg-warning-subtle text-warning"
                    )}
                  >
                    {item.isCorrect ? (
                      <CircleCheck className="size-3.5" aria-hidden="true" />
                    ) : (
                      <CircleAlert className="size-3.5" aria-hidden="true" />
                    )}
                    {item.isCorrect ? "Đúng" : "Chưa đúng"}
                  </span>
                </div>
                <p className="whitespace-pre-wrap break-words text-xl font-medium text-foreground">
                  {item.displayText}
                </p>
                <dl className="grid gap-2.5 rounded-lg border border-border/80 bg-surface-subtle/50 p-3.5 text-sm sm:grid-cols-2">
                  {!item.isCorrect ? (
                    <div>
                      <dt className="text-xs text-muted-foreground">
                        Bạn chọn
                      </dt>
                      <dd
                        lang={language}
                        className={cn(
                          "mt-0.5 whitespace-pre-wrap break-words font-medium text-warning",
                          language === "ja" && "font-ja"
                        )}
                      >
                        {item.submittedAnswer}
                      </dd>
                    </div>
                  ) : null}
                  <div>
                    <dt className="text-xs text-muted-foreground">
                      Đáp án đúng
                    </dt>
                    <dd
                      lang={language}
                      className={cn(
                        "mt-0.5 whitespace-pre-wrap break-words font-medium text-foreground",
                        language === "ja" && "font-ja"
                      )}
                    >
                      {item.expectedAnswer}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">
                      Từ / cụm từ
                    </dt>
                    <dd
                      lang={language}
                      className={cn(
                        "mt-0.5 whitespace-pre-wrap break-words font-medium text-foreground",
                        language === "ja" && "font-ja"
                      )}
                    >
                      {item.term}
                    </dd>
                  </div>
                  {item.alternativeReadings.length ? (
                    <div className="sm:col-span-2">
                      <dt className="text-xs text-muted-foreground">
                        Cách đọc được chấp nhận khác
                      </dt>
                      <dd
                        lang={language}
                        className={cn("mt-1.5", language === "ja" && "font-ja")}
                      >
                        <ul className="flex flex-wrap gap-1.5">
                          {item.alternativeReadings.map(
                            (reading, readingIndex) => (
                              <li
                                key={`${item.itemId}:${readingIndex}`}
                                className="whitespace-pre-wrap break-words rounded-md border border-border bg-surface px-2 py-0.5 text-xs"
                              >
                                {reading}
                              </li>
                            )
                          )}
                        </ul>
                      </dd>
                    </div>
                  ) : null}
                </dl>
              </li>
            ) : null
          })}
        </ol>
      </div>
    </section>
  )
}
