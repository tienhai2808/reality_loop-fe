"use client"

import { useEffect, useId, useRef, useState, type ReactNode } from "react"
import { Check, Minus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import type { WritingPracticeQuestion } from "../api/practice-schemas"

export function PracticeQuestion({
  question,
  languageCode,
  questionCount,
  disabled,
  onSubmit,
  onNext,
  onPrevious,
  presentation,
  reviewOnly = false,
  nextLabel = "Câu tiếp",
}: {
  question: Pick<
    WritingPracticeQuestion,
    | "id"
    | "position"
    | "answeredAt"
    | "options"
    | "selectedOptionIndex"
    | "correctOptionIndex"
    | "isCorrect"
  > & { symbol?: string }
  presentation?: {
    prompt?: ReactNode
    renderPrompt?: (selectedOptionIndex: number | null) => ReactNode
    instruction: ReactNode
    explanation?: ReactNode
    optionLanguage?: string
  }
  reviewOnly?: boolean
  languageCode?: string
  questionCount: number
  disabled: boolean
  onSubmit: (selectedOptionIndex: number) => void
  onNext: () => void
  onPrevious?: () => void
  nextLabel?: string
}) {
  const [selected, setSelected] = useState<number | null>(null)
  const groupId = useId()
  const heading = useRef<HTMLHeadingElement | null>(null)
  const feedback = useRef<HTMLParagraphElement | null>(null)
  const answered = question.answeredAt !== null

  useEffect(() => {
    if (reviewOnly) return
    if (answered) feedback.current?.focus()
    else heading.current?.focus()
  }, [answered, question.id, reviewOnly])

  useEffect(() => {
    if (reviewOnly || disabled) return

    function handleKeyDown(event: KeyboardEvent) {
      if (
        event.defaultPrevented ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey
      ) {
        return
      }
      if (document.querySelector('[role="dialog"], [role="alertdialog"]')) {
        return
      }
      const target = event.target instanceof Element ? event.target : null
      if (
        target &&
        (target.closest(
          'a, button, select, textarea, [contenteditable="true"], [role="button"], [role="menuitem"], [role="option"]'
        ) ||
          (target instanceof HTMLInputElement && target.type !== "radio"))
      ) {
        return
      }

      if (!answered) {
        const num = Number(event.key)
        if (
          /^[1-9]$/.test(event.key) &&
          num >= 1 &&
          num <= question.options.length
        ) {
          event.preventDefault()
          setSelected(num - 1)
        } else if (event.key === "Enter" && selected !== null) {
          event.preventDefault()
          onSubmit(selected)
        }
      } else if (event.key === "Enter") {
        event.preventDefault()
        onNext()
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [answered, disabled, onNext, onSubmit, question.options.length, reviewOnly, selected])

  const activeSelected = answered
    ? (question.selectedOptionIndex ?? null)
    : selected

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2
          ref={heading}
          tabIndex={-1}
          className="rounded-sm text-sm font-medium text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Câu {question.position + 1}/{questionCount}
        </h2>
        {!reviewOnly && !answered ? (
          <span className="hidden text-xs text-muted-foreground/80 sm:inline">
            Phím tắt:{" "}
            <kbd className="rounded border border-border bg-muted/60 px-1 py-0.5 font-mono text-[11px]">
              1–{question.options.length}
            </kbd>{" "}
            để chọn ·{" "}
            <kbd className="rounded border border-border bg-muted/60 px-1 py-0.5 font-mono text-[11px]">
              Enter ↵
            </kbd>{" "}
            để kiểm tra
          </span>
        ) : null}
      </div>

      {presentation?.renderPrompt ? (
        presentation.renderPrompt(activeSelected)
      ) : presentation?.prompt ? (
        presentation.prompt
      ) : (
        <p
          lang={languageCode}
          className="font-ja break-all py-1 text-center text-7xl leading-relaxed sm:text-8xl"
        >
          {question.symbol}
        </p>
      )}

      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault()
          if (!answered && selected !== null && !disabled) onSubmit(selected)
        }}
      >
        <fieldset
          disabled={disabled || answered || reviewOnly}
          className="space-y-2.5"
        >
          <legend className="mb-2 text-base font-medium">
            {presentation ? presentation.instruction : "Chữ này đọc thế nào?"}
          </legend>
          {question.options.map((option, index) => {
            const chosen = answered
              ? question.selectedOptionIndex === index
              : selected === index
            const isCorrectOption =
              answered && question.correctOptionIndex === index
            const isWrongChoice = answered && chosen && !question.isCorrect
            return (
              <label
                key={`${question.id}:${index}`}
                className={cn(
                  "group flex min-h-12 cursor-pointer items-center gap-3.5 rounded-lg border border-border bg-surface px-3.5 py-2.5 text-base outline-none transition-all hover:bg-surface-subtle hover:border-border-strong focus-within:ring-2 focus-within:ring-ring motion-reduce:transition-none",
                  !answered &&
                    chosen &&
                    "border-primary bg-primary/5 ring-1 ring-primary shadow-xs",
                  answered &&
                    isCorrectOption &&
                    "border-success/60 bg-success-subtle text-foreground",
                  answered &&
                    isWrongChoice &&
                    "border-warning/60 bg-warning-subtle text-foreground",
                  answered &&
                    !isCorrectOption &&
                    !isWrongChoice &&
                    "opacity-50",
                  (answered || disabled) && "cursor-default"
                )}
              >
                <input
                  className="sr-only"
                  type="radio"
                  name={groupId}
                  value={index}
                  checked={chosen}
                  onChange={() => setSelected(index)}
                  disabled={disabled || answered || reviewOnly}
                />
                <span
                  aria-hidden="true"
                  className={cn(
                    "flex size-6 shrink-0 items-center justify-center rounded-md border text-xs font-semibold tabular-nums transition-colors",
                    !answered && chosen
                      ? "border-primary bg-primary text-primary-foreground shadow-xs"
                      : answered && isCorrectOption
                        ? "border-success bg-success text-success-foreground"
                        : answered && isWrongChoice
                          ? "border-warning bg-warning text-warning-foreground"
                          : "border-border bg-surface-subtle text-muted-foreground group-hover:border-foreground/30"
                  )}
                >
                  {index + 1}
                </span>
                <span
                  lang={presentation?.optionLanguage}
                  className="min-w-0 flex-1 break-words font-medium"
                >
                  {option}
                </span>
                {isCorrectOption ? (
                  <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-success">
                    <Check className="size-4" aria-hidden="true" />
                    Đúng
                  </span>
                ) : isWrongChoice ? (
                  <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-warning">
                    <Minus className="size-4" aria-hidden="true" />
                    Bạn chọn
                  </span>
                ) : null}
              </label>
            )
          })}
        </fieldset>

        {answered ? (
          <p
            ref={feedback}
            tabIndex={-1}
            role="status"
            className={cn(
              "rounded-md p-3 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring",
              question.isCorrect
                ? "bg-success-subtle/80 text-success border border-success/30"
                : "bg-warning-subtle/80 text-warning border border-warning/30"
            )}
          >
            {question.isCorrect
              ? "✓ Chính xác"
              : question.correctOptionIndex === null
                ? "Chưa đúng"
                : `Chưa đúng. ${presentation ? "Đáp án đúng" : "Cách đọc đúng"}: ${question.options[question.correctOptionIndex]}`}
          </p>
        ) : null}

        {answered && presentation?.explanation}

        {reviewOnly && !answered ? (
          <p className="text-sm text-muted-foreground">Chưa trả lời</p>
        ) : null}

        {!reviewOnly ? (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            {onPrevious ? (
              <Button
                type="button"
                variant="ghost"
                disabled={disabled}
                onClick={onPrevious}
              >
                Câu trước
              </Button>
            ) : (
              <span />
            )}
            {answered ? (
              <Button type="button" disabled={disabled} onClick={onNext}>
                <span>{nextLabel}</span>
                <kbd className="ml-1.5 hidden rounded bg-primary-foreground/20 px-1 py-0.5 font-mono text-[10px] sm:inline-block">Enter ↵</kbd>
              </Button>
            ) : (
              <Button type="submit" disabled={disabled || selected === null}>
                <span>Kiểm tra</span>
                {selected !== null ? (
                  <kbd className="ml-1.5 hidden rounded bg-primary-foreground/20 px-1 py-0.5 font-mono text-[10px] sm:inline-block">Enter ↵</kbd>
                ) : null}
              </Button>
            )}
          </div>
        ) : null}
      </form>
    </div>
  )
}
