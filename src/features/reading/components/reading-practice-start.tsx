"use client"

import Link from "next/link"
import { useCallback, useEffect, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { History, Loader2, Play, RotateCcw } from "lucide-react"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useCurriculumSource } from "@/features/curriculum/model/curriculum-source-context"
import { activityQuestionPolicy } from "@/features/curriculum/model/curriculum-navigation"
import { useCatalogResource } from "@/features/language-foundations/hooks/use-catalog"
import {
  CatalogFeedback,
  CatalogLoading,
} from "@/features/language-foundations/components/catalog-feedback"
import {
  normalizeFoundationsError,
  type FoundationsError,
} from "@/features/language-foundations/api/language-foundations-errors"
import {
  listReadingPractice,
  startReadingPractice,
} from "../api/reading-practice-api"
import type { ReadingPassageDetail } from "../api/reading-schemas"
import { useReadingPracticeOptions } from "../hooks/use-reading-practice-options"
import {
  readingSessionHref,
  readingHistoryHref,
  useReadingPractice,
} from "../model/reading-practice-context"
import { readingMessages as messages } from "../messages"
import { ReadingPassageStatistics } from "./reading-progress"

export function ReadingPracticeStart({
  profileId,
  code,
  detail,
  refreshMaterial,
}: {
  profileId: string
  code: string
  detail: ReadingPassageDetail | null
  refreshMaterial: () => Promise<void>
}) {
  const scope = useReadingPractice(profileId)
  const curriculum = useCurriculumSource()
  const options = useReadingPracticeOptions(profileId)
  const option = options.data?.items.find((item) =>
    detail ? item.id === detail.passage.id : item.code === code
  )
  const activityPolicy = activityQuestionPolicy(curriculum?.activity ?? null)
  const policy =
    activityPolicy && options.policy
      ? {
          ...options.policy,
          minQuestionCount: activityPolicy.min,
          maxQuestionCount: activityPolicy.max,
          defaultQuestionCount: activityPolicy.defaultCount,
        }
      : options.policy
  const max =
    policy && option
      ? Math.min(policy.maxQuestionCount, option.availableQuestionCount)
      : 0
  const min = policy?.minQuestionCount ?? 1
  const [chosen, setChosen] = useState<number | null>(null)
  const count = Math.max(
    min,
    Math.min(chosen ?? policy?.defaultQuestionCount ?? min, max)
  )
  const [phase, setPhase] = useState<
    "restoring" | "ready" | "starting" | "created"
  >("restoring")
  const [error, setError] = useState<FoundationsError | null>(null)
  const active = useRef<AbortController | null>(null)
  const initialPending = useRef(scope.pendingStart(code))
  const pending = scope.pendingStart(code)
  const { restoreStart, holdStart } = scope
  const router = useRouter()
  useEffect(() => {
    let cancelled = false
    void Promise.resolve().then(() => {
      if (cancelled) return
      const restored = initialPending.current ?? restoreStart(code)
      initialPending.current = undefined
      if (restored) holdStart(restored)
      setPhase("ready")
    })
    return () => {
      cancelled = true
      active.current?.abort()
    }
  }, [code, restoreStart, holdStart])
  const resumeLoader = useCallback(
    (signal: AbortSignal) =>
      listReadingPractice(
        profileId,
        { passageCode: code, status: "InProgress" },
        null,
        signal,
        1
      ),
    [profileId, code]
  )
  const resume = useCatalogResource(
    `reading-resume:${profileId}:${code}:${scope.revision}`,
    resumeLoader
  )
  const versionMatches = !!detail && option?.version === detail.passage.version
  const canStart =
    !!option?.canStart && !!policy && max >= min && versionMatches
  async function start() {
    if (
      active.current ||
      phase !== "ready" ||
      (error?.retryAt && error.retryAt > Date.now())
    )
      return
    if (!pending && !canStart) return
    let payload = pending
    const controller = new AbortController()
    active.current = controller
    setError(null)
    setPhase("starting")
    try {
      if (!payload) {
        if (!option || !detail) return
        const activity =
          curriculum?.activity?.kind === "ReadingPractice"
            ? await curriculum.prepare(
                "ReadingPractice",
                option.code,
                count,
                controller.signal
              )
            : null
        if (controller.signal.aborted) return
        payload = {
          requestId: crypto.randomUUID(),
          passageCode: activity?.source?.code ?? option.code,
          passageVersion: activity?.source?.version ?? detail.passage.version,
          questionCount: count,
        }
        scope.holdStart(payload)
      }
      const snapshot = await startReadingPractice(
        profileId,
        payload,
        controller.signal
      )
      if (controller.signal.aborted) return
      scope.remember(snapshot)
      scope.forgetStart(code, payload.requestId)
      scope.invalidate()
      setPhase("created")
      const href = readingSessionHref(profileId, snapshot.session.id)
      router.push(curriculum?.href(href) ?? href)
    } catch (value) {
      if (controller.signal.aborted) return
      const problem = normalizeFoundationsError(value)
      setError(problem)
      if ([400, 404, 409, 413].includes(problem.status ?? 0)) {
        if (payload) scope.forgetStart(code, payload.requestId)
        void options.reload()
        if (problem.status === 409 || problem.status === 404)
          void refreshMaterial()
        if (problem.status === 409 || problem.status === 404)
          void curriculum?.reload()
      }
      setPhase("ready")
    } finally {
      if (active.current === controller) active.current = null
    }
  }
  return (
    <div className="space-y-5">
      {detail ? (
        <ReadingPassageStatistics
          profileId={profileId}
          passageId={detail.passage.id}
        />
      ) : null}
      {phase === "restoring" ? (
        <CatalogLoading label={messages.practice.restoring} />
      ) : null}
      {options.status === "loading" ? (
        <CatalogLoading label={messages.practice.loadingOptions} />
      ) : null}
      <CatalogFeedback
        error={options.error}
        onRetry={() => void options.reload()}
      />
      <CatalogFeedback
        error={error}
        onRetry={() => {
          if (pending || canStart) void start()
          else void options.reload()
        }}
      />
      {pending ? (
        <p role="status" className="text-sm leading-7 text-muted-foreground">
          {messages.practice.pendingStart}
        </p>
      ) : null}
      {option && !versionMatches && !pending ? (
        <>
          <p className="text-sm leading-7 text-muted-foreground">
            {messages.practice.sourceChanged}
          </p>
          <Button variant="outline" onClick={() => void refreshMaterial()}>
            {messages.reload}
          </Button>
        </>
      ) : null}
      {option && policy && max > min ? (
        <div className="space-y-2">
          <label
            htmlFor="reading-question-count"
            className="text-sm font-medium text-foreground"
          >
            {messages.practice.questionCount}
          </label>
          <Select
            items={Array.from(
              { length: Math.max(0, max - min + 1) },
              (_, index) => {
                const value = min + index
                return {
                  value: String(value),
                  label: messages.questionCount(value),
                }
              }
            )}
            value={String(pending?.questionCount ?? count)}
            onValueChange={(value) => {
              if (value) setChosen(Number(value))
            }}
            disabled={phase !== "ready" || !!pending || !canStart}
          >
            <SelectTrigger id="reading-question-count">
              <SelectValue placeholder={messages.practice.questionCount} />
            </SelectTrigger>
            <SelectContent>
              {Array.from(
                { length: Math.max(0, max - min + 1) },
                (_, index) => min + index
              ).map((value) => (
                <SelectItem key={value} value={String(value)}>
                  {messages.questionCount(value)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      ) : null}
      {!option && options.data?.nextCursor ? (
        <>
          <p className="text-sm leading-7 text-muted-foreground">
            {messages.practice.optionNotLoaded}
          </p>
          <Button
            variant="outline"
            disabled={options.loadingMore || phase !== "ready"}
            onClick={() => void options.loadMore()}
          >
            {options.loadingMore
              ? messages.loadingMore
              : messages.practice.loadOptions}
          </Button>
        </>
      ) : null}
      {!canStart &&
      !pending &&
      options.status === "ready" &&
      !options.data.nextCursor ? (
        <p className="text-sm leading-7 text-muted-foreground">
          {messages.practice.unavailable}
        </p>
      ) : null}
      {phase === "created" ? (
        <p
          role="status"
          className="inline-flex items-center gap-2 text-sm text-muted-foreground"
        >
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          <span>{messages.practice.created}</span>
        </p>
      ) : (
        <Button
          className="min-h-11 w-full"
          disabled={phase !== "ready" || (!pending && !canStart) || !!error}
          aria-busy={phase === "starting"}
          onClick={() => void start()}
        >
          {phase === "starting" ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              <span>{messages.practice.starting}</span>
            </>
          ) : pending ? (
            <>
              <RotateCcw className="size-4" aria-hidden="true" />
              <span>{messages.practice.recoverStart}</span>
            </>
          ) : (
            <>
              <Play className="size-4" aria-hidden="true" />
              <span>{messages.practice.start}</span>
            </>
          )}
        </Button>
      )}
      {resume.status === "loading" ? (
        <CatalogLoading label={messages.practice.loadingResume} />
      ) : null}
      <CatalogFeedback
        error={resume.error}
        onRetry={() => void resume.reload()}
      />
      <div className="flex flex-wrap items-center gap-2">
        {resume.data?.items[0] ? (
          <Link
            className={buttonVariants({ variant: "outline", size: "sm" })}
            href={
              curriculum?.href(
                readingSessionHref(profileId, resume.data.items[0].id)
              ) ?? readingSessionHref(profileId, resume.data.items[0].id)
            }
          >
            <Play className="size-3.5 shrink-0" aria-hidden="true" />
            <span>{messages.practice.resume}</span>
          </Link>
        ) : null}
        <Link
          className={buttonVariants({ variant: "outline", size: "sm" })}
          href={readingHistoryHref(profileId, code)}
        >
          <History
            className="size-3.5 shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
          <span>{messages.practice.history}</span>
        </Link>
      </div>
    </div>
  )
}
