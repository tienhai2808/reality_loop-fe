"use client"

import { useEffect, useRef, useState, useId } from "react"
import { Loader2, Play } from "lucide-react"
import { motion } from "motion/react"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  CatalogFeedback,
  CatalogLoading,
} from "@/features/language-foundations/components/catalog-feedback"
import {
  FoundationsError,
  normalizeFoundationsError,
} from "@/features/language-foundations/api/language-foundations-errors"
import { cn } from "@/lib/utils"
import {
  checkTopicPractice,
  generateTopicPractice,
} from "../api/learning-topics-api"
import type {
  TopicQuestion,
  TopicPracticeCheckRequest,
  TopicPracticeCheckResponse,
} from "../api/learning-topics-schemas"
import { LearningTopicResults } from "./learning-topic-results"

type PracticeState =
  | { phase: "setup"; notice?: string }
  | { phase: "generating" }
  | {
      phase: "answering" | "checking"
      questions: TopicQuestion[]
      selections: Record<string, string>
      index: number
    }
  | {
      phase: "results"
      questions: TopicQuestion[]
      result: TopicPracticeCheckResponse
    }

const COUNT_OPTIONS = [
  { value: "5", label: "5 câu" },
  { value: "10", label: "10 câu" },
] as const

export function LearningTopicPractice({
  language,
  topicCode,
  backHref,
  refreshContent,
  available,
}: {
  language: string
  topicCode: string
  backHref?: string
  refreshContent: () => Promise<void>
  available: boolean
}) {
  const [state, setState] = useState<PracticeState>({ phase: "setup" })
  const [questionCount, setQuestionCount] = useState(5)
  const [error, setError] = useState<FoundationsError | null>(null)
  const active = useRef<AbortController | null>(null)
  const retained = useRef<TopicPracticeCheckRequest | null>(null)
  const [lockedAnswers, setLockedAnswers] = useState(false)
  const heading = useRef<HTMLHeadingElement | null>(null)
  const radioName = useId()
  const index =
    state.phase === "answering" || state.phase === "checking"
      ? state.index
      : null
  useEffect(() => {
    heading.current?.focus()
  }, [index, state.phase])
  useEffect(
    () => () => {
      active.current?.abort()
      retained.current = null
    },
    []
  )

  async function generate() {
    if (
      active.current ||
      !available ||
      (error?.retryAt && error.retryAt > Date.now())
    )
      return
    const controller = new AbortController()
    active.current = controller
    retained.current = null
    setLockedAnswers(false)
    setError(null)
    setState({ phase: "generating" })
    try {
      const batch = await generateTopicPractice(
        language,
        topicCode,
        questionCount,
        controller.signal
      )
      if (!controller.signal.aborted)
        setState({
          phase: "answering",
          questions: batch.items,
          selections: {},
          index: 0,
        })
    } catch (value) {
      if (!controller.signal.aborted) {
        if (normalizeFoundationsError(value).status === 409) {
          setState({
            phase: "setup",
            notice:
              "Nội dung học đã thay đổi. Hãy xem lại nội dung mới rồi tạo bài luyện khác.",
          })
          await refreshContent()
        } else {
          handleError(value)
          setState({ phase: "setup" })
        }
      }
    } finally {
      if (active.current === controller) active.current = null
    }
  }
  function handleError(value: unknown) {
    const problem = normalizeFoundationsError(value)
    const messages: Record<number, string> = {
      400: "Chưa thể tạo hoặc kiểm tra bài luyện. Hãy kiểm tra số câu hoặc tạo một bài mới; chủ đề có thể chưa đủ lựa chọn phù hợp.",
      404: "Chủ đề hoặc một số mục luyện hiện không còn khả dụng.",
      413: "Bài gửi vượt giới hạn dung lượng. Hãy tạo bài mới với ít câu hơn.",
    }
    setError(
      new FoundationsError(
        messages[problem.status ?? 0] ?? problem.message,
        problem.status,
        problem.retryAt,
        problem.traceId
      )
    )
  }
  async function check() {
    if (
      active.current ||
      state.phase !== "answering" ||
      (error?.retryAt && error.retryAt > Date.now())
    )
      return
    const payload = retained.current ?? {
      answers: state.questions.map((question) => ({
        itemId: question.itemId,
        answer: state.selections[question.itemId],
        version: question.version,
        vocabularyVersion: question.vocabularyVersion,
      })),
    }
    if (payload.answers.some((answer) => typeof answer.answer !== "string"))
      return
    retained.current = payload
    setLockedAnswers(true)
    const controller = new AbortController()
    active.current = controller
    setError(null)
    setState({ ...state, phase: "checking" })
    try {
      const result = await checkTopicPractice(
        language,
        topicCode,
        payload,
        controller.signal
      )
      if (controller.signal.aborted) return
      retained.current = null
      setLockedAnswers(false)
      setState({ phase: "results", questions: state.questions, result })
    } catch (value) {
      if (controller.signal.aborted) return
      const problem = normalizeFoundationsError(value)
      if (problem.status === 409) {
        retained.current = null
        setLockedAnswers(false)
        setState({
          phase: "setup",
          notice:
            "Nội dung học đã thay đổi. Bài cũ đã được bỏ; hãy xem lại nội dung mới rồi tạo bài luyện khác.",
        })
        await refreshContent()
      } else {
        handleError(problem)
        setState(state)
      }
    } finally {
      if (active.current === controller) active.current = null
    }
  }
  const busy = state.phase === "generating" || state.phase === "checking"
  const activeQuestion =
    state.phase === "answering" || state.phase === "checking"
      ? state.questions[state.index]
      : undefined
  const activeAllAnswered =
    state.phase === "answering" || state.phase === "checking"
      ? state.questions.every(
          (q) => typeof state.selections[q.itemId] === "string"
        )
      : false

  useEffect(() => {
    if (
      state.phase !== "answering" ||
      !activeQuestion ||
      busy ||
      lockedAnswers
    ) {
      return
    }
    const currentState = state
    const currentQuestion = activeQuestion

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
        num <= currentQuestion.options.length
      ) {
        event.preventDefault()
        setState({
          ...currentState,
          selections: {
            ...currentState.selections,
            [currentQuestion.itemId]: currentQuestion.options[num - 1],
          },
        })
      } else if (event.key === "ArrowLeft" && currentState.index > 0) {
        event.preventDefault()
        setState({ ...currentState, index: currentState.index - 1 })
      } else if (
        event.key === "ArrowRight" &&
        currentState.index < currentState.questions.length - 1
      ) {
        event.preventDefault()
        setState({ ...currentState, index: currentState.index + 1 })
      } else if (event.key === "Enter") {
        if (currentState.index < currentState.questions.length - 1) {
          event.preventDefault()
          setState({ ...currentState, index: currentState.index + 1 })
        } else if (activeAllAnswered && !error) {
          event.preventDefault()
          void check()
        }
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  })

  if (state.phase === "results")
    return (
      <LearningTopicResults
        questions={state.questions}
        result={state.result}
        language={language}
        backHref={backHref}
        onAgain={() => void generate()}
        disabled={busy || !available}
      />
    )
  const question = activeQuestion
  const answeredCount =
    state.phase === "answering" || state.phase === "checking"
      ? state.questions.filter(
          (q) => typeof state.selections[q.itemId] === "string"
        ).length
      : 0
  const remainingCount =
    state.phase === "answering" || state.phase === "checking"
      ? state.questions.length - answeredCount
      : 0

  return (
    <section
      className="max-w-2xl space-y-5"
      aria-label="Luyện đọc theo chủ đề"
      aria-busy={busy}
    >
      <h2
        ref={heading}
        tabIndex={-1}
        className="rounded-sm text-xl font-semibold tracking-tight outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        Luyện đọc
      </h2>
      {state.phase === "setup" && state.notice ? (
        <p role="status" className="text-sm leading-7 text-muted-foreground">
          {state.notice}
        </p>
      ) : null}
      <CatalogFeedback
        error={error}
        onRetry={() => void (retained.current ? check() : generate())}
      />
      {busy ? (
        <CatalogLoading
          label={
            state.phase === "generating"
              ? "Đang tạo bài luyện…"
              : "Đang kiểm tra đáp án…"
          }
        />
      ) : null}
      {state.phase === "setup" ? (
        <div className="max-w-xl space-y-5">
          <p className="text-sm leading-6 text-muted-foreground">
            Chọn cách đọc phù hợp cho từng mục rồi gửi toàn bộ bài để xem kết
            quả chi tiết.
          </p>
          <div className="space-y-2">
            <label
              htmlFor="topic-practice-count"
              className="text-sm font-medium text-foreground"
            >
              Số lượng câu hỏi
            </label>
            <Select
              items={COUNT_OPTIONS}
              value={String(questionCount)}
              onValueChange={(val) => {
                if (val) setQuestionCount(Number(val))
              }}
              disabled={!available}
            >
              <SelectTrigger id="topic-practice-count" className="max-w-xs">
                <SelectValue placeholder="Chọn số câu" />
              </SelectTrigger>
              <SelectContent>
                {COUNT_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2 rounded-lg border border-border bg-surface-subtle/50 p-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Thông tin bài luyện
            </h3>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <span className="block text-xs text-muted-foreground">
                  Hình thức
                </span>
                <span className="font-medium text-foreground">
                  Chấm sau khi hoàn tất
                </span>
              </div>
              <div>
                <span className="block text-xs text-muted-foreground">
                  Số lượng
                </span>
                <span className="font-medium text-foreground">
                  {questionCount} câu trắc nghiệm
                </span>
              </div>
            </div>
          </div>
          <Button
            disabled={!available || !!error}
            onClick={() => void generate()}
          >
            <Play className="size-4" aria-hidden="true" />
            <span>Bắt đầu luyện</span>
          </Button>
        </div>
      ) : null}
      {question &&
      (state.phase === "answering" || state.phase === "checking") ? (
        <div className="space-y-5">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Tiến độ đã chọn</span>
              <span className="tabular-nums">
                {answeredCount} / {state.questions.length} câu
              </span>
            </div>
            <div
              role="progressbar"
              aria-label="Số câu đã chọn đáp án"
              aria-valuenow={answeredCount}
              aria-valuemin={0}
              aria-valuemax={state.questions.length}
              className="h-2 w-full overflow-hidden rounded-full bg-muted"
            >
              <div
                className="h-full rounded-full bg-primary transition-[width] duration-300 ease-out motion-reduce:transition-none"
                style={{
                  width: `${(answeredCount / Math.max(state.questions.length, 1)) * 100}%`,
                }}
              />
            </div>
          </div>

          <nav
            aria-label="Danh sách câu hỏi"
            className="flex flex-wrap gap-1.5"
          >
            {state.questions.map((item, idx) => {
              const isCurrent = idx === state.index
              const isAnswered = typeof state.selections[item.itemId] === "string"
              return (
                <button
                  key={item.itemId}
                  type="button"
                  disabled={busy}
                  aria-current={isCurrent ? "step" : undefined}
                  aria-label={`Câu ${idx + 1}${isAnswered ? ", đã chọn" : ", chưa chọn"}`}
                  onClick={() => setState({ ...state, index: idx })}
                  className={cn(
                    "inline-flex size-8 items-center justify-center rounded-md border text-xs font-semibold tabular-nums outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
                    isCurrent
                      ? "border-primary bg-primary text-primary-foreground shadow-xs"
                      : isAnswered
                        ? "border-primary/40 bg-primary/10 text-primary hover:bg-primary/15"
                        : "border-border bg-surface text-muted-foreground hover:border-border-strong hover:text-foreground"
                  )}
                >
                  {idx + 1}
                </button>
              )
            })}
          </nav>

          <motion.div
            key={question.itemId}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.16, ease: "easeOut" }}
            className="space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-medium text-muted-foreground">
                Câu {state.index + 1}/{state.questions.length}
              </p>
              <span className="hidden text-xs text-muted-foreground/80 sm:inline">
                Phím tắt:{" "}
                <kbd className="rounded border border-border bg-muted/60 px-1 py-0.5 font-mono text-[11px]">
                  1–{question.options.length}
                </kbd>{" "}
                chọn ·{" "}
                <kbd className="rounded border border-border bg-muted/60 px-1 py-0.5 font-mono text-[11px]">
                  ←/→
                </kbd>{" "}
                chuyển câu
              </span>
            </div>

            <p className="whitespace-pre-wrap break-words py-2 text-3xl font-medium leading-relaxed text-foreground">
              {question.displayText}
            </p>

            <fieldset disabled={busy || lockedAnswers} className="space-y-2.5">
              <legend className="mb-2 text-base font-medium">
                Chọn cách đọc đúng
              </legend>
              {question.options.map((option, optionIndex) => {
                const chosen = state.selections[question.itemId] === option
                return (
                  <label
                    key={`${question.itemId}:${optionIndex}`}
                    className={cn(
                      "group flex min-h-12 cursor-pointer items-center gap-3.5 rounded-lg border border-border bg-surface px-3.5 py-2.5 text-base outline-none transition-all hover:border-border-strong hover:bg-surface-subtle focus-within:ring-2 focus-within:ring-ring motion-reduce:transition-none",
                      chosen &&
                        "border-primary bg-primary/5 ring-1 ring-primary shadow-xs",
                      (busy || lockedAnswers) && "cursor-default opacity-75"
                    )}
                  >
                    <input
                      className="sr-only"
                      type="radio"
                      name={radioName}
                      checked={chosen}
                      onChange={() =>
                        setState({
                          ...state,
                          selections: {
                            ...state.selections,
                            [question.itemId]: option,
                          },
                        })
                      }
                    />
                    <span
                      aria-hidden="true"
                      className={cn(
                        "flex size-6 shrink-0 items-center justify-center rounded-md border text-xs font-semibold tabular-nums transition-colors",
                        chosen
                          ? "border-primary bg-primary text-primary-foreground shadow-xs"
                          : "border-border bg-surface-subtle text-muted-foreground group-hover:border-foreground/30"
                      )}
                    >
                      {optionIndex + 1}
                    </span>
                    <span
                      lang={language}
                      className={cn(
                        "min-w-0 flex-1 whitespace-pre-wrap break-words font-medium",
                        language === "ja" && "font-ja"
                      )}
                    >
                      {option}
                    </span>
                  </label>
                )
              })}
            </fieldset>
          </motion.div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="ghost"
                disabled={busy || state.index === 0}
                onClick={() => setState({ ...state, index: state.index - 1 })}
              >
                Câu trước
              </Button>
              {state.index < state.questions.length - 1 ? (
                <Button
                  type="button"
                  variant="outline"
                  disabled={busy}
                  onClick={() => setState({ ...state, index: state.index + 1 })}
                >
                  Câu tiếp
                </Button>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {remainingCount > 0 ? (
                <span className="text-xs text-muted-foreground">
                  Còn {remainingCount} câu chưa chọn
                </span>
              ) : null}
              <Button
                type="button"
                variant={activeAllAnswered ? "default" : "outline"}
                disabled={
                  busy || !!error || lockedAnswers || !activeAllAnswered
                }
                aria-busy={state.phase === "checking"}
                onClick={() => void check()}
              >
                {state.phase === "checking" ? (
                  <>
                    <Loader2
                      className="size-4 animate-spin"
                      aria-hidden="true"
                    />
                    <span>Đang chấm bài…</span>
                  </>
                ) : (
                  <span>Kiểm tra toàn bộ bài</span>
                )}
              </Button>
            </div>
          </div>

          {lockedAnswers && !busy && error && error.status !== 429 ? (
            <Button
              variant="ghost"
              onClick={() => {
                if (error.retryAt && error.retryAt > Date.now()) return
                retained.current = null
                setLockedAnswers(false)
                setError(null)
                setState({ phase: "setup" })
              }}
            >
              Bỏ bài này, chọn bài mới
            </Button>
          ) : null}
        </div>
      ) : null}
    </section>
  )
}
