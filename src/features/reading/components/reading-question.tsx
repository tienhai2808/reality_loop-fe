"use client"

import { useEffect, useId, useRef } from "react"
import { Check, Minus, Sparkles } from "lucide-react"
import { cn } from "@/lib/utils"
import type {
  ReadingQuestion as Question,
  ReadingResultItem,
} from "../api/reading-schemas"
import { readingMessages as messages } from "../messages"
import { ReadingTranslationNote } from "./reading-content"

export function ReadingQuestion({
  question,
  selected,
  result,
  disabled,
  onSelect,
}: {
  question: Pick<
    Question,
    "id" | "prompt" | "options" | "translationLocale"
  > & { isTranslationFallback?: boolean }
  selected: number | undefined
  result:
    | Pick<
        ReadingResultItem,
        | "selectedOptionIndex"
        | "correctOptionIndex"
        | "isCorrect"
        | "selectedAnswer"
        | "correctAnswer"
        | "explanation"
        | "translationLocale"
      >
    | undefined
  disabled: boolean
  onSelect: (index: number) => void
}) {
  const group = useId()
  const feedback = useRef<HTMLParagraphElement>(null)
  const answered = !!result
  useEffect(() => {
    if (result) feedback.current?.focus()
  }, [result])

  useEffect(() => {
    if (disabled || answered) return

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

      const num = Number(event.key)
      if (
        /^[1-9]$/.test(event.key) &&
        num >= 1 &&
        num <= question.options.length
      ) {
        event.preventDefault()
        onSelect(num - 1)
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [answered, disabled, onSelect, question.options.length])

  const isPromptJa = question.translationLocale === "ja"

  return (
    <div className="space-y-4">
      <fieldset disabled={disabled || answered} className="space-y-2.5">
        <legend
          lang={question.translationLocale}
          className={cn(
            "mb-3 whitespace-pre-wrap text-base font-medium leading-7 text-foreground",
            isPromptJa && "font-ja"
          )}
        >
          {question.prompt}
        </legend>
        {question.options.map((option, index) => {
          const chosen = (result?.selectedOptionIndex ?? selected) === index
          const correct = answered && result.correctOptionIndex === index
          const wrong = answered && chosen && !result.isCorrect
          return (
            <label
              key={`${question.id}:${index}`}
              className={cn(
                "group flex min-h-12 cursor-pointer items-start gap-3.5 rounded-lg border border-border bg-background px-3.5 py-2.5 text-sm leading-6 outline-none transition-all hover:border-border-strong hover:bg-surface-subtle focus-within:ring-2 focus-within:ring-ring motion-reduce:transition-none",
                !answered &&
                  chosen &&
                  "border-primary bg-primary/5 ring-1 ring-primary shadow-xs",
                answered &&
                  correct &&
                  "border-success/60 bg-success-subtle text-foreground",
                answered &&
                  wrong &&
                  "border-warning/60 bg-warning-subtle text-foreground",
                answered && !correct && !wrong && "opacity-55",
                (answered || disabled) && "cursor-default"
              )}
            >
              <input
                type="radio"
                name={group}
                value={index}
                checked={chosen}
                onChange={() => onSelect(index)}
                disabled={disabled || answered}
                className="sr-only"
              />
              <span
                aria-hidden="true"
                className={cn(
                  "mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-md border text-xs font-semibold tabular-nums transition-colors",
                  !answered && chosen
                    ? "border-primary bg-primary text-primary-foreground shadow-xs"
                    : answered && correct
                      ? "border-success bg-success text-success-foreground"
                      : answered && wrong
                        ? "border-warning bg-warning text-warning-foreground"
                        : "border-border bg-surface-subtle text-muted-foreground group-hover:border-foreground/30"
                )}
              >
                {index + 1}
              </span>
              <span
                lang={question.translationLocale}
                className={cn(
                  "min-w-0 flex-1 whitespace-pre-wrap pt-0.5 font-medium [overflow-wrap:break-word]",
                  isPromptJa && "font-ja"
                )}
              >
                {option}
              </span>
              {correct ? (
                <span className="mt-0.5 inline-flex shrink-0 items-center gap-1 text-xs font-medium text-success">
                  <Check className="size-4" aria-hidden="true" />
                  <span>{messages.correct}</span>
                </span>
              ) : wrong ? (
                <span className="mt-0.5 inline-flex shrink-0 items-center gap-1 text-xs font-medium text-warning">
                  <Minus className="size-4" aria-hidden="true" />
                  <span>{messages.selected}</span>
                </span>
              ) : null}
            </label>
          )
        })}
      </fieldset>
      <ReadingTranslationNote
        locale={question.translationLocale}
        fallback={question.isTranslationFallback ?? false}
      />
      {result ? (
        <section
          className="space-y-3 border-t border-border pt-4"
          aria-label={messages.explanation}
        >
          <p
            ref={feedback}
            tabIndex={-1}
            role="status"
            className={cn(
              "rounded-md border p-3 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring",
              result.isCorrect
                ? "border-success/30 bg-success-subtle/80 text-success"
                : "border-warning/30 bg-warning-subtle/80 text-warning"
            )}
          >
            {result.isCorrect
              ? `✓ ${messages.correct}`
              : `${messages.incorrect}. ${messages.correctAnswer}: ${result.correctAnswer}`}
          </p>
          <dl className="space-y-2 text-sm leading-7">
            <div>
              <dt className="text-muted-foreground">{messages.yourAnswer}</dt>
              <dd lang={result.translationLocale}>{result.selectedAnswer}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">
                {messages.correctAnswer}
              </dt>
              <dd lang={result.translationLocale}>{result.correctAnswer}</dd>
            </div>
          </dl>
          <div className="space-y-2 rounded-lg border border-border/80 bg-surface-subtle p-4 text-sm">
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <Sparkles className="size-3.5 text-primary" aria-hidden="true" />
              <span>{messages.explanation}</span>
            </div>
            <p
              lang={result.translationLocale}
              className={cn(
                "whitespace-pre-wrap leading-relaxed text-foreground/90 [overflow-wrap:break-word]",
                result.translationLocale === "ja" && "font-ja"
              )}
            >
              {result.explanation}
            </p>
          </div>
        </section>
      ) : null}
    </div>
  )
}
