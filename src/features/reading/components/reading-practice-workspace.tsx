"use client"

import Link from "next/link"
import { useEffect, useRef, useState } from "react"
import {
  ArrowLeft,
  ArrowRight,
  BookText,
  HelpCircle,
  History,
  Loader2,
} from "lucide-react"
import { motion } from "motion/react"
import { cn } from "@/lib/utils"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogClose,
  DialogTrigger,
} from "@/components/ui/dialog"
import { useAuth } from "@/features/auth/hooks/use-auth"
import { useCurrentLearningProfile } from "@/features/learning-profile/hooks/use-current-learning-profile"
import { usePracticeSessionEngine } from "@/features/practice/hooks/use-practice-session-engine"
import {
  CatalogFeedback,
  CatalogLoading,
} from "@/features/language-foundations/components/catalog-feedback"
import { TopicTime } from "@/features/learning-topics/components/topic-progress"
import {
  getReadingPractice,
  answerReadingPractice,
  abandonReadingPractice,
} from "../api/reading-practice-api"
import type { ReadingPracticeSessionItem } from "../api/reading-practice-schemas"
import {
  useReadingPractice,
  readingHistoryHref,
} from "../model/reading-practice-context"
import { readingMessages as messages } from "../messages"
import { ReadingContent } from "./reading-content"
import { ReadingQuestion } from "./reading-question"
import { ReadingPassageStatistics } from "./reading-progress"

const api = {
  get: getReadingPractice,
  answer: answerReadingPractice,
  abandon: abandonReadingPractice,
}
export function ReadingPracticeWorkspace({
  profileId,
  sessionId,
}: {
  profileId: string
  sessionId: string
}) {
  const { state: auth } = useAuth()
  const { state } = useCurrentLearningProfile()
  if (auth.status !== "authenticated") return null
  return (
    <Session
      key={`${auth.user.id}:${auth.sessionId}:${profileId}:${sessionId}:${state.current?.profile.id}:${state.current?.profile.version}`}
      profileId={profileId}
      sessionId={sessionId}
    />
  )
}
function Session({
  profileId,
  sessionId,
}: {
  profileId: string
  sessionId: string
}) {
  // Every route entry restores the saved snapshot, including entries after creation.
  const practice = usePracticeSessionEngine(profileId, sessionId, null, api)
  const { snapshot, remember, invalidate, forgetStart } =
    useReadingPractice(profileId)
  const { state: current } = useCurrentLearningProfile()
  const [selected, setSelected] = useState<Partial<Record<string, number>>>({})
  const [confirm, setConfirm] = useState(false)
  const [submitted, setSubmitted] = useState<string | null>(null)
  const [acknowledged, setAcknowledged] = useState<string | null>(null)
  const seen = useRef<string | null>(null)
  const resultHeading = useRef<HTMLHeadingElement>(null)
  const detail = practice.detail
  const items = [...(detail?.items ?? [])].sort(
    (a, b) => a.position - b.position
  )
  const question = items.find((item) => item.id === practice.questionId)
  const position = question ? items.indexOf(question) : -1
  const busy = practice.status !== "ready"
  const ended = !!detail && detail.session.status !== "InProgress"
  const finalFeedback =
    detail?.session.status === "Completed" &&
    question?.id === submitted &&
    question.answeredAt !== null &&
    submitted !== acknowledged
  const results = ended && !finalFeedback
  useEffect(() => {
    if (!detail) return
    const receipt = `${detail.session.id}:${detail.session.version}:${detail.session.status}:${detail.session.progressRecordedAt}`
    if (seen.current !== null && seen.current !== receipt) invalidate()
    seen.current = receipt
    remember(detail)
    forgetStart(detail.session.passageCode, detail.session.requestId)
  }, [detail, invalidate, remember, forgetStart])
  useEffect(() => {
    if (results) resultHeading.current?.focus()
  }, [results])
  function next() {
    if (finalFeedback) {
      setAcknowledged(submitted)
      return
    }
    const nextItem =
      items.find(
        (item) =>
          item.answeredAt === null && item.position > (question?.position ?? -1)
      ) ??
      items.find((item) => item.answeredAt === null) ??
      items[position + 1]
    if (nextItem) practice.navigate(nextItem.id)
  }
  return (
    <div className="space-y-6">
      <nav
        aria-label="Điều hướng"
        className="flex flex-wrap items-center justify-between gap-3"
      >
        <Link
          className="inline-flex min-h-8 items-center gap-1.5 rounded-sm text-sm text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
          href="/learn/reading"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          <span>{messages.practice.leave}</span>
        </Link>
        <Link
          className="inline-flex min-h-8 items-center gap-1.5 rounded-sm text-sm text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
          href={readingHistoryHref(profileId, detail?.session.passageCode)}
        >
          <History className="size-4" aria-hidden="true" />
          <span>{messages.practice.history}</span>
        </Link>
      </nav>
      {current.current?.profile.id !== profileId ? (
        <p className="text-sm leading-7 text-muted-foreground">
          {messages.practice.originalProfile}
        </p>
      ) : null}
      {practice.status === "loading" ? (
        <>
          <h1 className="text-2xl font-semibold">
            {snapshot?.session.id === sessionId
              ? snapshot.session.title
              : messages.practice.title}
          </h1>
          <CatalogLoading label={messages.practice.loadingSession} />
        </>
      ) : null}
      <CatalogFeedback
        error={practice.error}
        onRetry={() => void practice.reload()}
      />
      {practice.notice ? (
        <p role="status" className="text-sm leading-7 text-muted-foreground">
          {messages.practice.recovered}
        </p>
      ) : null}
      {practice.status === "saving" || practice.status === "recovering" ? (
        <p
          role="status"
          className="inline-flex items-center gap-2 text-sm text-muted-foreground"
        >
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          <span>
            {practice.status === "saving"
              ? messages.practice.saving
              : messages.practice.recovering}
          </span>
        </p>
      ) : null}
      {detail && practice.error?.status !== 404 ? (
        <>
          <header className="space-y-1.5">
            <h1
              lang={detail.translationLocale ?? detail.session.targetLanguage}
              className={cn(
                "text-2xl font-semibold leading-snug tracking-tight",
                (detail.translationLocale ?? detail.session.targetLanguage) ===
                  "ja" && "font-ja"
              )}
            >
              {detail.session.title}
            </h1>
            <p className="text-sm text-muted-foreground">
              {messages.practice.answered(
                detail.session.answeredCount,
                detail.session.questionCount
              )}
            </p>
          </header>
          <nav
            className="flex flex-wrap gap-2 text-sm lg:hidden"
            aria-label={messages.navigation}
          >
            <a
              className={buttonVariants({ variant: "outline", size: "sm" })}
              href="#reading-passage"
            >
              <BookText className="size-4" aria-hidden="true" />
              <span>{messages.passageLink}</span>
            </a>
            <a
              className={buttonVariants({ variant: "outline", size: "sm" })}
              href="#reading-questions"
            >
              <HelpCircle className="size-4" aria-hidden="true" />
              <span>{messages.questionsLink}</span>
            </a>
          </nav>
          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
            <ReadingContent
              detail={{
                body: detail.body,
                translatedBody: detail.translatedBody,
                notes: detail.notes,
                passage: {
                  nativeTitle: detail.session.nativeTitle,
                  translationLocale: detail.translationLocale,
                  isTranslationFallback:
                    detail.translationLocale !==
                    detail.session.explanationLanguage,
                },
              }}
              language={detail.session.targetLanguage}
            />
            <section
              id="reading-questions"
              className="min-w-0 scroll-mt-20 space-y-5 rounded-lg border border-border bg-surface p-5"
              aria-label={messages.practice.title}
              aria-busy={busy}
            >
              {results ? (
                <div className="space-y-5">
                  <header className="space-y-4">
                    <div className="space-y-1">
                      <h2
                        ref={resultHeading}
                        tabIndex={-1}
                        className="rounded-sm text-xl font-semibold tracking-tight outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        {detail.session.status === "Completed"
                          ? messages.practice.completed
                          : messages.practice.abandoned}
                      </h2>
                      {detail.session.endedAt ? (
                        <p className="text-xs text-muted-foreground">
                          {messages.practice.finishedAt} ·{" "}
                          <TopicTime value={detail.session.endedAt} />
                        </p>
                      ) : null}
                    </div>
                    <div className="grid grid-cols-3 gap-3 rounded-lg border border-border bg-surface-subtle/60 p-4">
                      <div>
                        <span className="block text-xs text-muted-foreground">
                          {messages.correct}
                        </span>
                        <span className="mt-0.5 block text-lg font-semibold tabular-nums text-success">
                          {detail.session.correctCount}/
                          {detail.session.questionCount}
                        </span>
                      </div>
                      <div>
                        <span className="block text-xs text-muted-foreground">
                          {messages.incorrect}
                        </span>
                        <span className="mt-0.5 block text-lg font-semibold tabular-nums text-foreground">
                          {detail.session.incorrectCount}
                        </span>
                      </div>
                      <div>
                        <span className="block text-xs text-muted-foreground">
                          {detail.session.accuracyPercentage === null
                            ? messages.practice.unanswered
                            : "Độ chính xác"}
                        </span>
                        <span className="mt-0.5 block text-lg font-semibold tabular-nums text-foreground">
                          {detail.session.accuracyPercentage === null
                            ? detail.session.unansweredCount
                            : `${detail.session.accuracyPercentage}%`}
                        </span>
                      </div>
                    </div>
                    <div className="rounded-lg border border-border bg-surface-subtle/40 p-4">
                      <ReadingPassageStatistics
                        profileId={profileId}
                        passageId={detail.session.readingPassageId}
                        offerPractice
                      />
                    </div>
                  </header>
                  <div className="space-y-2">
                    <h3 className="text-base font-semibold">
                      {messages.practice.reviewAnswers}
                    </h3>
                    <ol className="divide-y divide-border border-t border-border">
                      {items.map((item) => (
                        <li key={item.id} className="space-y-3 py-5">
                          <h4 className="text-xs font-medium text-muted-foreground">
                            {messages.practice.position(
                              item.position + 1,
                              detail.session.questionCount
                            )}
                          </h4>
                          <SavedQuestion
                            item={item}
                            explanationLanguage={
                              detail.session.explanationLanguage
                            }
                            disabled
                            selected={undefined}
                            onSelect={() => {}}
                          />
                          {item.answeredAt === null ? (
                            <p className="text-sm text-muted-foreground">
                              {messages.practice.unanswered}
                            </p>
                          ) : null}
                        </li>
                      ))}
                    </ol>
                  </div>
                </div>
              ) : (
                <>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-base font-semibold">
                        {messages.questions}
                      </h2>
                      <span className="text-xs tabular-nums text-muted-foreground">
                        {detail.session.answeredCount}/
                        {detail.session.questionCount} câu
                      </span>
                    </div>
                    <div
                      role="progressbar"
                      aria-label={messages.practice.answered(
                        detail.session.answeredCount,
                        detail.session.questionCount
                      )}
                      aria-valuemin={0}
                      aria-valuemax={detail.session.questionCount}
                      aria-valuenow={detail.session.answeredCount}
                      className="h-2 w-full overflow-hidden rounded-full bg-muted"
                    >
                      <div
                        className="h-full rounded-full bg-primary transition-all duration-300 ease-out motion-reduce:transition-none"
                        style={{
                          width: `${(detail.session.answeredCount / Math.max(detail.session.questionCount, 1)) * 100}%`,
                        }}
                      />
                    </div>
                  </div>
                  {question ? (
                    <>
                      <div className="space-y-2">
                        <label
                          htmlFor="reading-practice-question-select"
                          className="text-sm font-medium text-foreground"
                        >
                          {messages.practice.position(
                            question.position + 1,
                            detail.session.questionCount
                          )}
                        </label>
                        <Select
                          items={items.map((item) => ({
                            value: item.id,
                            label: messages.questionState(
                              item.position + 1,
                              item.answeredAt === null
                                ? messages.practice.unanswered
                                : messages.checkedCount(1)
                            ),
                          }))}
                          value={question.id}
                          disabled={busy}
                          onValueChange={(value) => {
                            if (value) practice.navigate(value)
                          }}
                        >
                          <SelectTrigger id="reading-practice-question-select">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {items.map((item) => (
                              <SelectItem key={item.id} value={item.id}>
                                {messages.questionState(
                                  item.position + 1,
                                  item.answeredAt === null
                                    ? messages.practice.unanswered
                                    : messages.checkedCount(1)
                                )}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <motion.div
                        key={`${question.id}:${question.answeredAt}:${detail.session.version}`}
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.16, ease: "easeOut" }}
                      >
                        <SavedQuestion
                          key={question.id}
                          item={question}
                          explanationLanguage={detail.session.explanationLanguage}
                          selected={selected[question.id]}
                          disabled={busy}
                          onSelect={(index) => {
                            if (!busy && question.answeredAt === null)
                              setSelected((previous) => ({
                                ...previous,
                                [question.id]: index,
                              }))
                          }}
                        />
                      </motion.div>
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                        <Button
                          variant="ghost"
                          disabled={busy || position <= 0}
                          onClick={() => {
                            const previous = items[position - 1]
                            if (previous) practice.navigate(previous.id)
                          }}
                        >
                          <ArrowLeft className="size-4" aria-hidden="true" />
                          <span>{messages.previous}</span>
                        </Button>
                        {question.answeredAt !== null ? (
                          <Button disabled={busy} onClick={next}>
                            <span>
                              {finalFeedback
                                ? messages.practice.results
                                : messages.next}
                            </span>
                            <ArrowRight className="size-4" aria-hidden="true" />
                          </Button>
                        ) : (
                          <Button
                            disabled={
                              busy || selected[question.id] === undefined
                            }
                            onClick={() => {
                              const index = selected[question.id]
                              if (index === undefined) return
                              setSubmitted(question.id)
                              void practice.mutate({
                                kind: "answer",
                                questionId: question.id,
                                selectedOptionIndex: index,
                              })
                            }}
                          >
                            {messages.practice.submit}
                          </Button>
                        )}
                      </div>
                    </>
                  ) : null}
                  {!ended ? (
                    <Dialog
                      open={confirm}
                      onOpenChange={(open) => {
                        if (!busy) setConfirm(open)
                      }}
                    >
                      <DialogTrigger
                        render={<Button variant="ghost" disabled={busy} />}
                      >
                        {messages.practice.abandon}
                      </DialogTrigger>
                      <DialogContent className="max-w-md p-5 sm:p-6">
                        <DialogTitle className="text-lg font-semibold">
                          {messages.practice.abandonTitle}
                        </DialogTitle>
                        <DialogDescription className="text-sm leading-7 text-muted-foreground">
                          {messages.practice.abandonDescription}
                        </DialogDescription>
                        <div className="flex flex-wrap justify-end gap-2">
                          <DialogClose
                            render={
                              <Button variant="outline" disabled={busy} />
                            }
                          >
                            {messages.practice.cancelAbandon}
                          </DialogClose>
                          <Button
                            variant="destructive"
                            disabled={busy}
                            onClick={() => {
                              setConfirm(false)
                              void practice.mutate({ kind: "abandon" })
                            }}
                          >
                            {messages.practice.abandon}
                          </Button>
                        </div>
                      </DialogContent>
                    </Dialog>
                  ) : null}
                </>
              )}
            </section>
          </div>
        </>
      ) : null}
    </div>
  )
}
function SavedQuestion({
  item,
  explanationLanguage,
  selected,
  disabled,
  onSelect,
}: {
  item: ReadingPracticeSessionItem
  explanationLanguage: string
  selected: number | undefined
  disabled: boolean
  onSelect: (index: number) => void
}) {
  const result =
    item.answeredAt !== null &&
    item.selectedOptionIndex !== null &&
    item.correctOptionIndex !== null &&
    item.isCorrect !== null &&
    item.explanation !== null
      ? {
          selectedOptionIndex: item.selectedOptionIndex,
          correctOptionIndex: item.correctOptionIndex,
          isCorrect: item.isCorrect,
          selectedAnswer: item.options[item.selectedOptionIndex],
          correctAnswer: item.options[item.correctOptionIndex],
          explanation: item.explanation,
          translationLocale: item.translationLocale,
        }
      : undefined
  return (
    <ReadingQuestion
      question={{
        id: item.id,
        prompt: item.prompt,
        options: item.options,
        translationLocale: item.translationLocale,
        isTranslationFallback: item.translationLocale !== explanationLanguage,
      }}
      selected={selected}
      result={result}
      disabled={disabled}
      onSelect={onSelect}
    />
  )
}
