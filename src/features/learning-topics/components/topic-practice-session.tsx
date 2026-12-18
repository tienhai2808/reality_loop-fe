"use client"

import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { useCallback, useEffect, useRef, useState } from "react"
import { ArrowLeft, History } from "lucide-react"
import { motion } from "motion/react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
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
import {
  CatalogFeedback,
  CatalogLoading,
  ContentUnavailable,
} from "@/features/language-foundations/components/catalog-feedback"
import { usePracticeSessionEngine } from "@/features/practice/hooks/use-practice-session-engine"
import { PracticeQuestion } from "@/features/writing-system-practice/components/practice-question"
import {
  topicPracticeModes,
  type TopicPracticeMode,
  type TopicPracticeDetail,
} from "../model/topic-practice-modes"
import { ListeningPracticeQuestion } from "@/features/listening-practice/components/listening-practice-question"
import type { LearningTopicPracticeItem } from "../api/learning-topic-practice-schemas"
import {
  useTopicPractice,
  topicHistoryHref,
} from "../model/topic-practice-context"
import { TopicProgressDetail } from "./topic-progress"

export function TopicPracticeSession({
  profileId,
  sessionId,
  mode = "reading",
}: {
  profileId: string
  sessionId: string
  mode?: TopicPracticeMode
}) {
  const { state } = useAuth()
  const { detail, remember } = useTopicPractice(profileId, mode)
  const resumeLatest = useSearchParams().get("resume") === "1"
  const clear = useCallback(() => remember(null), [remember])
  if (state.status !== "authenticated") return null
  const initial =
    !resumeLatest &&
    detail?.session.learningProfileId === profileId &&
    detail.session.id === sessionId
      ? detail
      : null
  return (
    <SessionContent
      key={`${state.user.id}:${state.sessionId}:${profileId}:${sessionId}:${mode}:${resumeLatest}`}
      mode={mode}
      profileId={profileId}
      sessionId={sessionId}
      initial={initial}
      clear={clear}
    />
  )
}
function SessionContent({
  profileId,
  sessionId,
  initial,
  clear,
  mode,
}: {
  profileId: string
  sessionId: string
  mode: TopicPracticeMode
  initial: TopicPracticeDetail | null
  clear: () => void
}) {
  const config = topicPracticeModes[mode]
  const session = usePracticeSessionEngine(
    profileId,
    sessionId,
    initial,
    config.sessionApi
  )
  const { invalidate } = useTopicPractice(profileId, mode)
  const { state: current } = useCurrentLearningProfile()
  const [confirm, setConfirm] = useState(false)
  const [submitted, setSubmitted] = useState<string | null>(null)
  const [acknowledged, setAcknowledged] = useState<string | null>(null)
  const seen = useRef<string | null>(null)
  const heading = useRef<HTMLHeadingElement | null>(null)
  useEffect(() => {
    if (initial) clear()
  }, [initial, clear])
  const detail = session.detail
  const items = [...(detail?.items ?? [])].sort(
    (a, b) => a.position - b.position
  )
  const question = items.find((item) => item.id === session.questionId)
  const ended = !!detail && detail.session.status !== "InProgress"
  const finalFeedback =
    detail?.session.status === "Completed" &&
    question?.id === submitted &&
    question?.answeredAt !== null &&
    submitted !== acknowledged
  const results = ended && !finalFeedback
  const busy = session.status !== "ready"
  useEffect(() => {
    if (!detail) return
    const receipt = `${detail.session.id}:${detail.session.version}:${detail.session.progressRecordedAt ?? "pending"}`
    if (seen.current !== receipt) {
      seen.current = receipt
      invalidate()
    }
  }, [detail, invalidate])
  useEffect(() => {
    if (results) heading.current?.focus()
  }, [results])
  const previous = question
    ? items
        .filter(
          (item) =>
            item.position < question.position && item.answeredAt !== null
        )
        .at(-1)
    : undefined
  function next() {
    if (finalFeedback) {
      setAcknowledged(submitted)
      return
    }
    const item =
      items.find(
        (item) =>
          item.answeredAt === null && item.position > (question?.position ?? -1)
      ) ?? items.find((item) => item.answeredAt === null)
    if (item) session.navigate(item.id)
  }
  return (
    <div className="mx-auto min-w-0 max-w-2xl space-y-6">
      <nav
        aria-label="Điều hướng bài luyện"
        className="flex flex-wrap items-center justify-between gap-3 text-sm"
      >
        <Link
          className="inline-flex min-h-8 items-center gap-1.5 rounded-sm text-sm text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
          href="/learn/topics"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Về chủ đề học
        </Link>
        <Link
          className="inline-flex min-h-8 items-center gap-1.5 rounded-sm text-sm text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
          href={topicHistoryHref(profileId, undefined, mode)}
        >
          <History className="size-4" aria-hidden="true" />
          Lịch sử {config.shortLabel.toLowerCase()}
        </Link>
      </nav>
      {current.current?.profile.id !== profileId ? (
        <p className="text-sm text-muted-foreground">
          Bài này thuộc hồ sơ học khác. Các thao tác tiếp tục dùng hồ sơ gốc của
          bài.
        </p>
      ) : null}
      {session.status === "loading" ? (
        <CatalogLoading label="Đang tải bài đã lưu…" />
      ) : null}
      {session.error?.status === 404 ? (
        <ContentUnavailable title="Không tìm thấy bài luyện">
          Hãy mở lịch sử để chọn bài khác.
        </ContentUnavailable>
      ) : (
        <CatalogFeedback
          error={session.error}
          onRetry={() => void session.reload()}
        />
      )}
      {session.notice ? (
        <p role="status" className="text-sm leading-7 text-muted-foreground">
          {session.notice}
        </p>
      ) : null}
      {session.status === "saving" || session.status === "recovering" ? (
        <p role="status" className="text-sm text-muted-foreground">
          {session.status === "saving"
            ? "Đang lưu bài luyện…"
            : "Đang kiểm tra bài đã lưu…"}
        </p>
      ) : null}
      {detail && session.error?.status !== 404 ? (
        results ? (
          <section className="space-y-6">
            <header className="space-y-4">
              <div className="space-y-1">
                <h1
                  ref={heading}
                  tabIndex={-1}
                  className="rounded-sm text-2xl font-semibold tracking-tight outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {detail.session.status === "Completed"
                    ? "Đã hoàn thành"
                    : "Đã kết thúc sớm"}
                </h1>
                {detail.session.endedAt ? (
                  <p className="text-xs text-muted-foreground">
                    Kết thúc{" "}
                    <time dateTime={detail.session.endedAt}>
                      {new Intl.DateTimeFormat("vi-VN", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      }).format(new Date(detail.session.endedAt))}
                    </time>
                  </p>
                ) : null}
              </div>

              <div className="grid grid-cols-3 gap-3 rounded-lg border border-border bg-surface-subtle/60 p-4">
                <div>
                  <span className="block text-xs text-muted-foreground">
                    Đúng
                  </span>
                  <span className="mt-0.5 block text-lg font-semibold tabular-nums text-success">
                    {detail.session.correctCount}/{detail.session.questionCount}
                  </span>
                </div>
                <div>
                  <span className="block text-xs text-muted-foreground">
                    Chưa đúng
                  </span>
                  <span className="mt-0.5 block text-lg font-semibold tabular-nums text-foreground">
                    {detail.session.incorrectCount}
                  </span>
                </div>
                <div>
                  <span className="block text-xs text-muted-foreground">
                    {detail.session.accuracyPercentage === null
                      ? "Chưa trả lời"
                      : "Độ chính xác"}
                  </span>
                  <span className="mt-0.5 block text-lg font-semibold tabular-nums text-foreground">
                    {detail.session.accuracyPercentage === null
                      ? detail.session.unansweredCount
                      : `${detail.session.accuracyPercentage}%`}
                  </span>
                </div>
              </div>

              <div className="rounded-lg border border-border bg-surface p-4">
                <TopicProgressDetail
                  profileId={profileId}
                  topicId={detail.session.learningTopicId}
                  sessionLinks
                  mode={mode}
                />
              </div>
            </header>

            <div className="space-y-2">
              <h2 className="text-base font-semibold">Xem lại bài</h2>
              <ol className="divide-y divide-border border-t border-border">
                {items.map((item) => (
                  <li key={item.id} className="py-5">
                    <SessionQuestion
                    scope={`${mode}:${profileId}:${sessionId}`}
                      item={item}
                      count={detail.session.questionCount}
                      language={detail.session.targetLanguage}
                      disabled
                      reviewOnly
                      onSubmit={() => {}}
                      onNext={() => {}}
                    />
                  </li>
                ))}
              </ol>
            </div>
          </section>
        ) : (
          <section className="space-y-5">
            <h1 className="text-xl font-semibold tracking-tight">
              {config.title}
            </h1>
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Tiến độ bài luyện</span>
                <span className="tabular-nums">
                  {detail.session.answeredCount} /{" "}
                  {detail.session.questionCount} câu
                </span>
              </div>
              <div
                role="progressbar"
                aria-label="Số câu đã trả lời"
                aria-valuenow={detail.session.answeredCount}
                aria-valuemin={0}
                aria-valuemax={detail.session.questionCount}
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
              <motion.div
                key={`${question.id}:${question.answeredAt}:${detail.session.version}`}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.16, ease: "easeOut" }}
              >
                <SessionQuestion
                scope={`${mode}:${profileId}:${sessionId}`}
                  item={question}
                  count={detail.session.questionCount}
                  language={detail.session.targetLanguage}
                  disabled={busy}
                  onSubmit={(index) => {
                    setSubmitted(question.id)
                    void session.mutate({
                      kind: "answer",
                      questionId: question.id,
                      selectedOptionIndex: index,
                    })
                  }}
                  onNext={next}
                  nextLabel={finalFeedback ? "Xem kết quả" : undefined}
                  onPrevious={
                    previous && !ended
                      ? () => session.navigate(previous.id)
                      : undefined
                  }
                />
              </motion.div>
            ) : (
              <Button disabled={busy} onClick={() => void session.reload()}>
                Tải lại bài
              </Button>
            )}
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
                  Kết thúc bài
                </DialogTrigger>
                <DialogContent className="max-w-md p-5 sm:p-6">
                  <DialogTitle className="text-lg font-semibold">
                    Kết thúc bài luyện?
                  </DialogTitle>
                  <DialogDescription className="text-sm leading-7 text-muted-foreground">
                    Các câu đã trả lời được giữ lại. Bài kết thúc sớm sẽ không
                    cộng vào thống kê bài hoàn thành. Để luyện tiếp sau, hãy
                    quay về chủ đề.
                  </DialogDescription>
                  <div className="flex flex-wrap justify-end gap-2">
                    <DialogClose
                      render={<Button variant="outline" disabled={busy} />}
                    >
                      Luyện tiếp
                    </DialogClose>
                    <Button
                      variant="destructive"
                      disabled={busy}
                      onClick={() => {
                        setConfirm(false)
                        void session.mutate({ kind: "abandon" })
                      }}
                    >
                      Kết thúc bài
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            ) : null}
          </section>
        )
      ) : null}
    </div>
  )
}
function SessionQuestion({
  item,
  scope,
  ...props
}: {
  item: TopicPracticeDetail["items"][number]
  scope: string
  language: string
  count: number
  disabled: boolean
  reviewOnly?: boolean
  onSubmit: (index: number) => void
  onNext: () => void
  onPrevious?: () => void
  nextLabel?: string
}) {
  return "audioUrl" in item ? (
    <ListeningPracticeQuestion {...props} item={item} scope={scope} />
  ) : (
    <TopicQuestion {...props} item={item} />
  )
}

function TopicQuestion({
  item,
  language,
  count,
  ...props
}: {
  item: LearningTopicPracticeItem
  language: string
  count: number
  disabled: boolean
  reviewOnly?: boolean
  onSubmit: (index: number) => void
  onNext: () => void
  onPrevious?: () => void
  nextLabel?: string
}) {
  const isJa = language === "ja"
  return (
    <PracticeQuestion
      {...props}
      question={item}
      questionCount={count}
      presentation={{
        prompt: (
          <p
            lang={language}
            className={cn(
              "whitespace-pre-wrap break-words py-3 text-3xl font-medium leading-relaxed",
              isJa && "font-ja"
            )}
          >
            {item.displayText}
          </p>
        ),
        instruction: "Chọn cách đọc đúng",
        optionLanguage: language,
        explanation:
          item.answeredAt !== null ? (
            <dl className="grid gap-2.5 rounded-lg border border-border/80 bg-surface-subtle p-4 text-sm sm:grid-cols-2">
              {!item.isCorrect && item.selectedOptionIndex !== null ? (
                <div>
                  <dt className="text-xs text-muted-foreground">Bạn đã chọn</dt>
                  <dd
                    lang={language}
                    className={cn(
                      "mt-0.5 font-medium text-warning",
                      isJa && "font-ja"
                    )}
                  >
                    {item.options[item.selectedOptionIndex]}
                  </dd>
                </div>
              ) : null}
              <div>
                <dt className="text-xs text-muted-foreground">Từ / cụm từ</dt>
                <dd
                  lang={language}
                  className={cn(
                    "mt-0.5 font-medium text-foreground",
                    isJa && "font-ja"
                  )}
                >
                  {item.term}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">
                  Cách đọc chính
                </dt>
                <dd
                  lang={language}
                  className={cn(
                    "mt-0.5 font-medium text-foreground",
                    isJa && "font-ja"
                  )}
                >
                  {item.expectedAnswer}
                </dd>
              </div>
              {item.acceptedAnswers?.length ? (
                <div className="sm:col-span-2">
                  <dt className="text-xs text-muted-foreground">
                    Cách đọc được chấp nhận khác
                  </dt>
                  <dd
                    lang={language}
                    className={cn("mt-1.5", isJa && "font-ja")}
                  >
                    <ul className="flex flex-wrap gap-1.5">
                      {item.acceptedAnswers.map((reading, index) => (
                        <li
                          key={`${item.id}:accepted:${index}`}
                          className="whitespace-pre-wrap break-words rounded-md border border-border bg-surface px-2 py-0.5 text-xs"
                        >
                          {reading}
                        </li>
                      ))}
                    </ul>
                  </dd>
                </div>
              ) : null}
            </dl>
          ) : null,
      }}
    />
  )
}
