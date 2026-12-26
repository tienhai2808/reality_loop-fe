"use client"

import Link from "next/link"
import { useCallback, useEffect, useRef, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import {
  ArrowLeft,
  BookOpenText,
  Headphones,
  History,
  Loader2,
  Play,
} from "lucide-react"
import { Button, buttonVariants } from "@/components/ui/button"
import { useCurriculumSource } from "@/features/curriculum/model/curriculum-source-context"
import { activityQuestionPolicy } from "@/features/curriculum/model/curriculum-navigation"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useAuth } from "@/features/auth/hooks/use-auth"
import { useCurrentLearningProfile } from "@/features/learning-profile/hooks/use-current-learning-profile"
import { useCatalogResource } from "@/features/language-foundations/hooks/use-catalog"
import {
  CatalogFeedback,
  CatalogLoading,
  ContentUnavailable,
} from "@/features/language-foundations/components/catalog-feedback"
import {
  FoundationsError,
  normalizeFoundationsError,
} from "@/features/language-foundations/api/language-foundations-errors"
import {
  topicPracticeModes,
  topicSetupHref,
  type TopicPracticeMode,
  type TopicPracticeOptions,
} from "../model/topic-practice-modes"
import {
  readPendingStarts,
  savePendingStart,
  removePendingStart,
  type PendingTopicStart,
} from "../model/topic-practice-pending"
import {
  useTopicPractice,
  topicSessionHref,
  topicHistoryHref,
} from "../model/topic-practice-context"
import { TopicProgressDetail } from "./topic-progress"

export function LearningTopicPractice({
  language,
  topicCode,
  topicId,
  setup = false,
  mode = "reading",
}: {
  language: string
  topicCode: string
  topicId?: string
  setup?: boolean
  mode?: TopicPracticeMode
}) {
  const { state: auth } = useAuth()
  const { state } = useCurrentLearningProfile()
  const profile = state.current?.profile
  if (auth.status !== "authenticated" || !profile) return null
  if (language !== profile.targetLanguage)
    return (
      <p className="text-sm text-muted-foreground">
        Chọn hồ sơ học ngôn ngữ này trong Cài đặt để luyện và lưu kết quả.
      </p>
    )
  return (
    <PracticePanel
      key={`${auth.user.id}:${auth.sessionId}:${profile.id}:${profile.version}:${profile.explanationLanguage}:${topicCode}:${topicId}:${setup}:${mode}`}
      profileId={profile.id}
      userId={auth.user.id}
      topicCode={topicCode}
      topicId={topicId}
      setup={setup}
      mode={mode}
    />
  )
}
// Setup stays reachable when catalog content has since been unpublished:
// replaying a pending UUID can still return its existing session.
export function TopicPracticeSetup({
  topicCode,
  mode = "reading",
}: {
  topicCode: string
  mode?: TopicPracticeMode
}) {
  const { state } = useCurrentLearningProfile()
  const search = useSearchParams()
  const language =
    search.get("language") ?? state.current?.profile.targetLanguage
  if (!language) return null
  return (
    <div className="max-w-xl space-y-6">
      <Link
        className="inline-flex min-h-8 items-center gap-1.5 rounded-sm text-sm text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
        href={`/learn/topics/${encodeURIComponent(topicCode)}`}
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Về chủ đề
      </Link>
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">
          {topicPracticeModes[mode].title}
        </h1>
        <p className="text-sm leading-6 text-muted-foreground">
          Chọn số lượng câu hỏi và bắt đầu phiên luyện tập mới.
        </p>
      </header>
      <LearningTopicPractice
        language={language}
        topicCode={topicCode}
        setup
        mode={mode}
      />
    </div>
  )
}
function PracticePanel({
  profileId,
  userId,
  topicId,
  topicCode,
  setup,
  mode,
}: {
  profileId: string
  userId: string
  topicId?: string
  topicCode: string
  setup: boolean
  mode: TopicPracticeMode
}) {
  const config = topicPracticeModes[mode]
  const { revision } = useTopicPractice(profileId, mode)
  const curriculum = useCurriculumSource()
  const optionsLoader = useCallback(
    (signal: AbortSignal) => config.getOptions(profileId, signal),
    [profileId, config]
  )
  const resumeLoader = useCallback(
    (signal: AbortSignal) =>
      config.list(
        profileId,
        { topicCode, status: "InProgress" },
        null,
        signal,
        1
      ),
    [profileId, topicCode, config]
  )
  const options = useCatalogResource(
    `topic-options:${mode}:${profileId}`,
    optionsLoader
  )
  const resume = useCatalogResource(
    `topic-resume:${mode}:${profileId}:${topicCode}:${revision}`,
    resumeLoader
  )
  const option = options.data?.topics.find((topic) =>
    topicId ? topic.id === topicId : topic.code === topicCode
  )
  const progressTopicId = topicId ?? option?.id
  const Icon = mode === "listening" ? Headphones : BookOpenText
  return (
    <section
      className="flex flex-col justify-between space-y-4 rounded-lg border border-border bg-surface-subtle/40 p-5"
      aria-label={config.title}
    >
      <div className="space-y-4">
        <h2 className="inline-flex items-center gap-2 text-base font-semibold">
          <Icon className="size-4 text-primary" aria-hidden="true" />
          <span>{config.shortLabel}</span>
        </h2>
        {progressTopicId ? (
          <TopicProgressDetail
            profileId={profileId}
            topicId={progressTopicId}
            mode={mode}
          />
        ) : null}
        {options.status === "loading" ? (
          <CatalogLoading label="Đang tải lựa chọn luyện tập…" />
        ) : null}
        <CatalogFeedback
          error={options.error}
          onRetry={() => void options.reload()}
        />
        {setup ? (
          <StartForm
            mode={mode}
            userId={userId}
            profileId={profileId}
            topicCode={topicCode}
            options={options.data}
            option={option}
            refreshOptions={options.reload}
          />
        ) : option && options.data ? (
          option.availableQuestionCount >= options.data.minQuestionCount &&
          (!("canStart" in option) || option.canStart) ? (
            <div>
              <Link
                className={buttonVariants({ variant: "default", size: "sm" })}
                href={topicSetupHref(option.code, mode)}
              >
                <Play className="size-4 shrink-0" aria-hidden="true" />
                <span>
                  {config.shortLabel} · {option.availableQuestionCount} mục có
                  sẵn
                </span>
              </Link>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              {mode === "listening"
                ? "Chưa có đủ câu nghe phù hợp để tạo bài mới. Bạn vẫn có thể mở các bài đã lưu."
                : "Chưa đủ mục để tạo bài luyện."}
            </p>
          )
        ) : options.status === "ready" ? (
          <ContentUnavailable title="Chưa có lựa chọn luyện tập">
            Bạn vẫn có thể xem nội dung và các bài đã lưu.
          </ContentUnavailable>
        ) : null}
        {resume.status === "loading" ? (
          <CatalogLoading label="Đang kiểm tra bài chưa hoàn thành…" />
        ) : null}
        <CatalogFeedback
          error={resume.error}
          onRetry={() => void resume.reload()}
        />
      </div>
      <div className="flex flex-wrap items-center gap-2.5 pt-1">
        {resume.data?.items[0] ? (
          <Link
            className={buttonVariants({ variant: "outline", size: "sm" })}
            href={
              curriculum?.href(
                topicSessionHref(profileId, resume.data.items[0].id, mode)
              ) ?? topicSessionHref(profileId, resume.data.items[0].id, mode)
            }
          >
            <Play className="size-3.5 shrink-0" aria-hidden="true" />
            <span>Tiếp tục bài đang luyện</span>
          </Link>
        ) : null}
        <Link
          className={buttonVariants({ variant: "outline", size: "sm" })}
          href={topicHistoryHref(profileId, topicCode, mode)}
        >
          <History
            className="size-4 shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
          <span>Lịch sử {config.shortLabel.toLowerCase()}</span>
        </Link>
      </div>
    </section>
  )
}
function StartForm({
  mode,
  userId,
  profileId,
  topicCode,
  options,
  option,
  refreshOptions,
}: {
  userId: string
  profileId: string
  topicCode: string
  mode: TopicPracticeMode
  options: TopicPracticeOptions | null
  option: TopicPracticeOptions["topics"][number] | undefined
  refreshOptions: () => Promise<void>
}) {
  const curriculum = useCurriculumSource()
  const policy = activityQuestionPolicy(curriculum?.activity ?? null)
  const max =
    options && option
      ? Math.min(
          policy?.max ?? options.maxQuestionCount,
          option.availableQuestionCount
        )
      : 0
  const min = policy?.min ?? options?.minQuestionCount ?? 0
  const [chosenCount, setCount] = useState<number | null>(null)
  const count = Math.max(
    min,
    Math.min(
      chosenCount ?? policy?.defaultCount ?? options?.defaultQuestionCount ?? 0,
      max
    )
  )
  const [newAttempt, setNewAttempt] = useState(false)
  const [pendingId, setPendingId] = useState<string | null>(null)
  const [phase, setPhase] = useState<"restoring" | "ready" | "starting">(
    "restoring"
  )
  const [pending, setPending] = useState<PendingTopicStart[]>([])
  const [error, setError] = useState<FoundationsError | null>(null)
  const active = useRef<AbortController | null>(null)
  const config = topicPracticeModes[mode]
  const { remember, invalidate } = useTopicPractice(profileId, mode)
  const router = useRouter()
  const recovered =
    pending.find((item) => item.payload.requestId === pendingId) ?? pending[0]
  useEffect(() => {
    let cancelled = false
    void Promise.resolve().then(() => {
      if (cancelled) return
      try {
        setPending(readPendingStarts(userId, profileId, topicCode, mode))
        setPhase("ready")
      } catch {
        setError(
          new FoundationsError(
            "Cần cho phép lưu trữ cục bộ để khôi phục yêu cầu tạo bài sau khi tải lại."
          )
        )
        setPhase("ready")
      }
    })
    return () => {
      cancelled = true
      active.current?.abort()
    }
  }, [userId, profileId, topicCode, mode])
  const available =
    !!options &&
    !!option &&
    (!("canStart" in option) || option.canStart) &&
    max >= min
  async function start(retry = false) {
    if (
      active.current ||
      phase !== "ready" ||
      pending.some((item) => item.retryAt && item.retryAt > Date.now()) ||
      (error?.retryAt && error.retryAt > Date.now())
    )
      return
    if (
      !retry &&
      ((!newAttempt && recovered) ||
        !available ||
        !option ||
        !options ||
        count < min ||
        count > max)
    )
      return
    const operation: PendingTopicStart | undefined = retry
      ? recovered
      : {
          profileId,
          payload: {
            requestId: crypto.randomUUID(),
            topicCode: option?.code ?? topicCode,
            questionCount: count,
          },
          createdAt: Date.now(),
        }
    if (!operation || (operation.retryAt && operation.retryAt > Date.now()))
      return
    try {
      savePendingStart(userId, operation, mode)
    } catch {
      setError(
        new FoundationsError(
          "Không lưu được yêu cầu tạo bài. Hãy cho phép lưu trữ cục bộ rồi thử lại."
        )
      )
      return
    }
    setPendingId(operation.payload.requestId)
    setNewAttempt(false)
    setPending((previous) =>
      previous.some(
        (item) => item.payload.requestId === operation.payload.requestId
      )
        ? previous
        : [...previous, operation]
    )
    const controller = new AbortController()
    active.current = controller
    setPhase("starting")
    setError(null)
    try {
      if (!retry)
        await curriculum?.prepare(
          mode === "listening" ? "ListeningPractice" : "LearningTopicPractice",
          operation.payload.topicCode,
          operation.payload.questionCount,
          controller.signal
        )
      const detail = await config.start(
        operation.profileId,
        operation.payload,
        controller.signal
      )
      if (controller.signal.aborted) return
      try {
        removePendingStart(userId, operation, mode)
      } catch {
        /* Successful replay remains safe if storage cleanup is unavailable. */
      }
      setPending((previous) =>
        previous.filter(
          (item) => item.payload.requestId !== operation.payload.requestId
        )
      )
      remember(detail)
      invalidate()
      const href = topicSessionHref(
        operation.profileId,
        detail.session.id,
        mode
      )
      router.push(curriculum?.href(href) ?? href)
    } catch (value) {
      if (controller.signal.aborted) return
      const problem = normalizeFoundationsError(value)
      setError(problem)
      if ([400, 404, 413].includes(problem.status ?? 0)) {
        try {
          removePendingStart(userId, operation, mode)
          setPending((previous) =>
            previous.filter(
              (item) => item.payload.requestId !== operation.payload.requestId
            )
          )
        } catch {
          /* Keep recoverable metadata if cleanup fails. */
        }
      } else {
        const retained = { ...operation, retryAt: problem.retryAt }
        try {
          savePendingStart(userId, retained, mode)
        } catch {
          /* Original payload was saved before POST. */
        }
        setPending((previous) =>
          previous.map((item) =>
            item.payload.requestId === operation.payload.requestId
              ? retained
              : item
          )
        )
      }
      if (problem.status === 409 || problem.status === 400)
        void refreshOptions()
      if (problem.status === 404 || problem.status === 409)
        void curriculum?.reload()
      setPhase("ready")
    } finally {
      if (active.current === controller) active.current = null
    }
  }
  const retryAt = Math.max(0, ...pending.map((item) => item.retryAt ?? 0))
  const recoveryError =
    error ??
    (retryAt
      ? new FoundationsError("Yêu cầu đang chờ được xác nhận.", null, retryAt)
      : null)
  const pendingOptions = pending.map((item, index) => ({
    value: item.payload.requestId,
    label: `Yêu cầu ${index + 1} · ${item.payload.questionCount} câu`,
  }))
  const countOptions = Array.from(
    { length: Math.max(0, max - min + 1) },
    (_, i) => min + i
  ).map((value) => ({
    value: String(value),
    label: `${value} câu`,
  }))

  return (
    <div className="space-y-5">
      {phase === "restoring" ? (
        <CatalogLoading label="Đang kiểm tra yêu cầu chưa xác nhận…" />
      ) : null}
      {phase === "starting" ? (
        <p role="status" className="text-sm text-muted-foreground">
          Đang mở bài luyện…
        </p>
      ) : null}
      {recovered ? (
        <div className="space-y-3 rounded-lg border border-warning/40 bg-warning-subtle/40 p-4">
          <p role="status" className="text-sm leading-6 text-foreground">
            Có yêu cầu tạo bài chưa xác nhận ({recovered.payload.questionCount}{" "}
            câu). Xác nhận lại để mở đúng bài đã tạo.
          </p>
          {pending.length > 1 ? (
            <div className="space-y-2">
              <label
                htmlFor="topic-pending-request"
                className="text-sm font-medium text-foreground"
              >
                Yêu cầu đã lưu
              </label>
              <Select
                items={pendingOptions}
                value={recovered.payload.requestId}
                onValueChange={(value) => {
                  if (!value) return
                  setPendingId(value)
                  setNewAttempt(false)
                  if (!error?.retryAt) setError(null)
                }}
                disabled={phase !== "ready"}
              >
                <SelectTrigger id="topic-pending-request">
                  <SelectValue placeholder="Chọn yêu cầu đã lưu" />
                </SelectTrigger>
                <SelectContent>
                  {pendingOptions.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : null}
          {option && options ? (
            <Button
              variant="outline"
              size="sm"
              disabled={phase !== "ready"}
              onClick={() => {
                setNewAttempt((value) => !value)
                if (!error?.retryAt) setError(null)
              }}
            >
              {newAttempt ? "Quay lại yêu cầu đã lưu" : "Tạo một bài khác"}
            </Button>
          ) : null}
        </div>
      ) : null}
      {option ? (
        <div className="space-y-1">
          <h3
            lang={option.translationLocale ?? undefined}
            className="text-base font-semibold text-foreground"
          >
            {option.name}
          </h3>
          <p className="text-xs text-muted-foreground">
            {option.availableQuestionCount} mục có sẵn trong hệ thống
            {option.isTranslationFallback ? " · Bản dịch dự phòng" : ""}
          </p>
        </div>
      ) : null}
      {options && option && countOptions.length > 1 ? (
        <div className="space-y-2">
          <label
            htmlFor="topic-session-count"
            className="text-sm font-medium text-foreground"
          >
            Số lượng câu hỏi
          </label>
          <Select
            items={countOptions}
            value={String(
              !newAttempt && recovered ? recovered.payload.questionCount : count
            )}
            onValueChange={(val) => {
              if (val) setCount(Number(val))
            }}
            disabled={phase !== "ready" || (!!recovered && !newAttempt)}
          >
            <SelectTrigger id="topic-session-count">
              <SelectValue placeholder="Chọn số câu" />
            </SelectTrigger>
            <SelectContent>
              {countOptions.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      ) : null}
      {option && available ? (
        <div className="space-y-2 rounded-lg border border-border bg-surface-subtle/50 p-4">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Tóm tắt bài luyện
          </h4>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <span className="block text-xs text-muted-foreground">
                Chủ đề
              </span>
              <span className="font-medium text-foreground">{option.name}</span>
            </div>
            <div>
              <span className="block text-xs text-muted-foreground">
                Thời gian dự kiến
              </span>
              <span className="font-medium text-foreground">
                ~{Math.max(1, Math.round(count * 0.5))} phút ({count} câu)
              </span>
            </div>
          </div>
        </div>
      ) : null}
      <CatalogFeedback
        error={recoveryError}
        onRetry={() => {
          if (recovered) void start(!newAttempt)
          else setError(null)
        }}
      />
      {!available && !recovered ? (
        <p className="text-sm text-muted-foreground">
          {mode === "listening"
            ? "Chưa có đủ câu nghe phù hợp. Các bài nghe đã lưu vẫn có thể tiếp tục từ lịch sử."
            : "Chưa đủ mục để tạo bài luyện."}
        </p>
      ) : null}
      {!recoveryError ? (
        <Button
          disabled={
            phase !== "ready" || ((!recovered || newAttempt) && !available)
          }
          aria-busy={phase === "starting"}
          onClick={() => void start(!!recovered && !newAttempt)}
        >
          {phase === "starting" ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              <span>Đang tạo bài…</span>
            </>
          ) : recovered && !newAttempt ? (
            <span>Xác nhận yêu cầu đã lưu</span>
          ) : (
            <>
              <Play className="size-4" aria-hidden="true" />
              <span>Bắt đầu luyện</span>
            </>
          )}
        </Button>
      ) : null}
      {error?.status === 409 && recovered ? (
        <p className="text-sm text-muted-foreground">
          Lựa chọn đã được tải lại. Yêu cầu cũ vẫn giữ nguyên; bạn có thể xem
          lịch sử để kiểm tra kết quả.
        </p>
      ) : null}
    </div>
  )
}
