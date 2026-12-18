"use client"

import Link from "next/link"
import { useEffect, useMemo, useRef } from "react"
import {
  ArrowLeft,
  BookText,
  Check,
  HelpCircle,
  Loader2,
  Minus,
  RefreshCw,
  RotateCcw,
} from "lucide-react"
import { motion } from "motion/react"
import { cn } from "@/lib/utils"
import { Button, buttonVariants } from "@/components/ui/button"
import { useAuth } from "@/features/auth/hooks/use-auth"
import { useCurrentLearningProfile } from "@/features/learning-profile/hooks/use-current-learning-profile"
import {
  CatalogFeedback,
  CatalogLoading,
} from "@/features/language-foundations/components/catalog-feedback"
import { readingMessages as messages } from "../messages"
import { useReadingWorkspace } from "../hooks/use-reading-workspace"
import { ReadingContent, ReadingTranslationNote } from "./reading-content"
import { ReadingQuestion } from "./reading-question"

export function ReadingWorkspace({ code }: { code: string }) {
  const { state: auth } = useAuth()
  const { state } = useCurrentLearningProfile()
  const profile = state.current?.profile
  if (auth.status !== "authenticated" || !profile) return null
  return (
    <Workspace
      key={`${auth.user.id}:${auth.sessionId}:${profile.id}:${profile.version}:${profile.targetLanguage}:${profile.explanationLanguage}:${code}`}
      language={profile.targetLanguage}
      locale={profile.explanationLanguage}
      code={code}
    />
  )
}
function Workspace({
  language,
  locale,
  code,
}: {
  language: string
  locale: string
  code: string
}) {
  const state = useReadingWorkspace(language, locale, code)
  const questions = useMemo(() => state.page?.items ?? [], [state.page?.items])
  const currentIndex = questions.findIndex(
    (question) => question.id === state.questionId
  )
  const current = questions[currentIndex]
  const results = new Map(
    state.results.flatMap((result) =>
      result.items.map((item) => [item.questionId, item] as const)
    )
  )
  const questionHeading = useRef<HTMLHeadingElement>(null)
  const previousQuestion = useRef<string | null>(null)
  const hasFeedback = !!state.questionId && results.has(state.questionId)
  useEffect(() => {
    if (
      previousQuestion.current &&
      previousQuestion.current !== state.questionId &&
      !hasFeedback
    )
      questionHeading.current?.focus()
    previousQuestion.current = state.questionId
  }, [state.questionId, hasFeedback])

  useEffect(() => {
    if (state.busy || questions.length <= 1 || currentIndex < 0) return

    function handleArrowNav(event: KeyboardEvent) {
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

      if (event.key === "ArrowLeft" && currentIndex > 0) {
        const prev = questions[currentIndex - 1]
        if (prev) {
          event.preventDefault()
          state.navigate(prev.id)
        }
      } else if (
        event.key === "ArrowRight" &&
        currentIndex < questions.length - 1
      ) {
        const next = questions[currentIndex + 1]
        if (next) {
          event.preventDefault()
          state.navigate(next.id)
        }
      }
    }

    window.addEventListener("keydown", handleArrowNav)
    return () => window.removeEventListener("keydown", handleArrowNav)
  }, [currentIndex, questions, state])

  const selectedCount = questions.filter(
    (question) => state.selections[question.id] !== undefined
  ).length
  const pendingCount = questions.filter(
    (question) =>
      state.selections[question.id] !== undefined && !results.has(question.id)
  ).length
  const titleLang = state.detail?.passage.translationLocale ?? language

  return (
    <div className="space-y-6">
      <Link
        href="/learn/reading"
        className="inline-flex min-h-8 items-center gap-1.5 rounded-sm text-sm text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        <span>{messages.backToCatalog}</span>
      </Link>
      {state.phase === "loading" ? (
        <CatalogLoading label={messages.loadingPassage} />
      ) : null}
      {state.notice ? (
        <p
          role="status"
          className="rounded-md border border-warning/30 bg-warning-subtle/40 p-3 text-sm leading-6 text-foreground/90"
        >
          {state.notice}
        </p>
      ) : null}
      <CatalogFeedback error={state.error} onRetry={() => void state.retry()} />
      {state.detail ? (
        <>
          <header className="space-y-1.5">
            <h1
              lang={titleLang}
              className={cn(
                "text-2xl font-semibold leading-snug tracking-tight",
                titleLang === "ja" && "font-ja"
              )}
            >
              {state.detail.passage.title}
            </h1>
            <ReadingTranslationNote
              locale={state.detail.passage.translationLocale}
              fallback={state.detail.passage.isTranslationFallback}
            />
          </header>
          <nav
            className="flex flex-wrap gap-2 text-sm lg:hidden"
            aria-label={messages.navigation}
          >
            <a
              className={buttonVariants({ variant: "outline", size: "sm" })}
              href="#reading-passage"
            >
              <BookText
                className="size-4 text-muted-foreground"
                aria-hidden="true"
              />
              <span>{messages.passageLink}</span>
            </a>
            <a
              className={buttonVariants({ variant: "outline", size: "sm" })}
              href="#reading-questions"
            >
              <HelpCircle
                className="size-4 text-muted-foreground"
                aria-hidden="true"
              />
              <span>{messages.questionsLink}</span>
            </a>
          </nav>
          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
            <ReadingContent
              key={state.generation}
              detail={state.detail}
              language={language}
            />
            <section
              id="reading-questions"
              className="min-w-0 scroll-mt-20 space-y-5 rounded-lg border border-border bg-surface p-5 lg:sticky lg:top-20"
              aria-labelledby="reading-question-heading"
              aria-busy={state.busy}
            >
              <div className="flex items-center justify-between gap-2">
                <h2
                  id="reading-question-heading"
                  className="text-base font-semibold tracking-tight"
                >
                  {messages.questions}
                </h2>
                {questions.length ? (
                  <span className="text-xs tabular-nums text-muted-foreground">
                    {results.size}/{questions.length} đã chấm
                  </span>
                ) : null}
              </div>
              {state.phase === "loading-questions" ? (
                <CatalogLoading label={messages.loadingQuestions} />
              ) : null}
              {questions.length ? (
                <>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span>
                        {messages.selectedCount(selectedCount, questions.length)}
                      </span>
                      <span className="tabular-nums">
                        {messages.checkedCount(results.size)}
                      </span>
                    </div>
                    <div
                      role="progressbar"
                      aria-label="Tiến độ trả lời câu hỏi đọc hiểu"
                      aria-valuemin={0}
                      aria-valuemax={questions.length}
                      aria-valuenow={selectedCount}
                      className="h-1.5 overflow-hidden rounded-full bg-muted"
                    >
                      <div
                        className="h-full rounded-full bg-primary transition-[width] duration-300 ease-out motion-reduce:transition-none"
                        style={{
                          width: `${(selectedCount / Math.max(questions.length, 1)) * 100}%`,
                        }}
                      />
                    </div>
                  </div>
                  <nav
                    aria-label={messages.questions}
                    className="flex flex-wrap gap-1.5"
                  >
                    {questions.map((question, index) => {
                      const result = results.get(question.id)
                      const isCurrent = question.id === state.questionId
                      const isSelected =
                        state.selections[question.id] !== undefined
                      const label = result
                        ? result.isCorrect
                          ? messages.correct
                          : messages.incorrect
                        : isSelected
                          ? messages.selected
                          : messages.unselected
                      return (
                        <button
                          key={question.id}
                          type="button"
                          disabled={state.busy}
                          onClick={() => state.navigate(question.id)}
                          aria-current={isCurrent ? "step" : undefined}
                          aria-label={messages.questionState(index + 1, label)}
                          className={cn(
                            "inline-flex h-8 min-w-8 items-center justify-center gap-1 rounded-md border px-2 text-xs font-semibold tabular-nums outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
                            isCurrent
                              ? "border-primary bg-primary text-primary-foreground shadow-xs"
                              : result
                                ? result.isCorrect
                                  ? "border-success/40 bg-success-subtle text-success hover:bg-success-subtle/80"
                                  : "border-warning/40 bg-warning-subtle text-warning hover:bg-warning-subtle/80"
                                : isSelected
                                  ? "border-primary/40 bg-primary/10 text-primary hover:bg-primary/15"
                                  : "border-border bg-surface-subtle text-muted-foreground hover:border-border-strong hover:text-foreground"
                          )}
                        >
                          <span>{index + 1}</span>
                          {result ? (
                            result.isCorrect ? (
                              <Check className="size-3" aria-hidden="true" />
                            ) : (
                              <Minus className="size-3" aria-hidden="true" />
                            )
                          ) : null}
                        </button>
                      )
                    })}
                  </nav>
                  {current ? (
                    <motion.div
                      key={current.id}
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.14, ease: "easeOut" }}
                      className="space-y-4"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h3
                          ref={questionHeading}
                          tabIndex={-1}
                          className="rounded-sm text-xs font-medium text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          {messages.position(currentIndex + 1, questions.length)}
                        </h3>
                        {!results.has(current.id) ? (
                          <span className="hidden text-[11px] text-muted-foreground/80 sm:inline">
                            <kbd className="rounded border border-border bg-muted/60 px-1 py-0.5 font-mono">
                              1–{current.options.length}
                            </kbd>{" "}
                            chọn ·{" "}
                            <kbd className="rounded border border-border bg-muted/60 px-1 py-0.5 font-mono">
                              ←/→
                            </kbd>{" "}
                            đổi câu
                          </span>
                        ) : null}
                      </div>
                      <ReadingQuestion
                        key={current.id}
                        question={current}
                        selected={state.selections[current.id]}
                        result={results.get(current.id)}
                        disabled={state.busy}
                        onSelect={(index) => state.select(current.id, index)}
                      />
                      <div className="flex flex-wrap justify-between gap-2 pt-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={state.busy || currentIndex <= 0}
                          onClick={() => {
                            const previous = questions[currentIndex - 1]
                            if (previous) state.navigate(previous.id)
                          }}
                        >
                          {messages.previous}
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={
                            state.busy || currentIndex >= questions.length - 1
                          }
                          onClick={() => {
                            const next = questions[currentIndex + 1]
                            if (next) state.navigate(next.id)
                          }}
                        >
                          {messages.next}
                        </Button>
                      </div>
                    </motion.div>
                  ) : null}
                  <Button
                    className="h-auto min-h-11 w-full whitespace-normal py-2.5"
                    disabled={state.busy || !!state.error || pendingCount === 0}
                    aria-busy={state.phase === "checking"}
                    onClick={() => void state.check()}
                  >
                    {state.phase === "checking" ? (
                      <>
                        <Loader2
                          className="size-4 animate-spin"
                          aria-hidden="true"
                        />
                        <span>{messages.checking}</span>
                      </>
                    ) : (
                      <span>
                        {messages.check}
                        {pendingCount > 0 ? ` (${pendingCount})` : ""}
                      </span>
                    )}
                  </Button>
                </>
              ) : state.phase !== "loading-questions" ? (
                <p className="text-sm leading-6 text-muted-foreground">
                  {messages.noQuestions}
                </p>
              ) : null}
              {state.page?.nextCursor ? (
                <Button
                  variant="outline"
                  size="sm"
                  disabled={state.busy || !!state.error}
                  onClick={() => void state.loadMore()}
                >
                  {state.phase === "loading-more"
                    ? messages.loadingMore
                    : messages.loadMoreQuestions}
                </Button>
              ) : null}
              {state.results.length ? (
                <div
                  className="space-y-4 border-t border-border pt-4"
                  aria-live="polite"
                >
                  {state.results.map((result, index) => (
                    <section
                      key={index}
                      className="space-y-3 rounded-lg border border-border bg-surface-subtle/60 p-4"
                    >
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        {messages.resultTitle}
                      </h3>
                      <div className="grid grid-cols-3 gap-3">
                        <div>
                          <span className="block text-xs text-muted-foreground">
                            {messages.correct}
                          </span>
                          <span className="mt-0.5 block text-lg font-semibold tabular-nums text-success">
                            {result.correctCount}/{result.questionCount}
                          </span>
                        </div>
                        <div>
                          <span className="block text-xs text-muted-foreground">
                            {messages.incorrect}
                          </span>
                          <span className="mt-0.5 block text-lg font-semibold tabular-nums text-foreground">
                            {result.incorrectCount}
                          </span>
                        </div>
                        <div>
                          <span className="block text-xs text-muted-foreground">
                            Chính xác
                          </span>
                          <span className="mt-0.5 block text-lg font-semibold tabular-nums text-foreground">
                            {result.accuracyPercentage}%
                          </span>
                        </div>
                      </div>
                    </section>
                  ))}
                  <p className="text-xs leading-5 text-muted-foreground">
                    {messages.partialResult}
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={state.busy}
                    onClick={state.retryPractice}
                  >
                    <RotateCcw
                      className="size-3.5 text-muted-foreground"
                      aria-hidden="true"
                    />
                    <span>{messages.retryPractice}</span>
                  </Button>
                </div>
              ) : null}
              <div className="border-t border-border/60 pt-3">
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={state.busy || !!state.error}
                  onClick={() => void state.reload()}
                >
                  <RefreshCw
                    className="size-3.5 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <span>{messages.reload}</span>
                </Button>
              </div>
            </section>
          </div>
        </>
      ) : null}
    </div>
  )
}
