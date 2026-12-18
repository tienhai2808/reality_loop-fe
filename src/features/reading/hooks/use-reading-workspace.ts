"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { FoundationsError } from "@/features/language-foundations/api/language-foundations-errors"
import { readingMessages as messages } from "../messages"
import { ReadingError, normalizeReadingError } from "../api/reading-errors"
import {
  getReadingPassage,
  getReadingQuestions,
  checkReadingAnswers,
  readingRequestBytes,
} from "../api/reading-api"
import type {
  ReadingPassageDetail,
  ReadingQuestionPage,
  ReadingCheckRequest,
  ReadingResult,
} from "../api/reading-schemas"

type RetryAction = "reload" | "more" | "check"
type WorkspaceState = {
  phase:
    | "loading"
    | "loading-questions"
    | "ready"
    | "loading-more"
    | "checking"
    | "error"
  detail: ReadingPassageDetail | null
  page: ReadingQuestionPage | null
  selections: Partial<Record<string, number>>
  results: ReadingResult[]
  questionId: string | null
  error: FoundationsError | null
  retryAction: RetryAction
  notice: string | null
  generation: number
}
function emptyWorkspace(generation: number): WorkspaceState {
  return {
    phase: "loading",
    detail: null,
    page: null,
    selections: {},
    results: [],
    questionId: null,
    error: null,
    retryAction: "reload",
    notice: null,
    generation,
  }
}
function mergeQuestions(
  previous: ReadingQuestionPage,
  next: ReadingQuestionPage
): ReadingQuestionPage {
  if (
    previous.passageId !== next.passageId ||
    previous.passageVersion !== next.passageVersion ||
    previous.requestedLocale !== next.requestedLocale ||
    (next.nextCursor !== null && next.nextCursor === previous.nextCursor)
  )
    throw new FoundationsError(messages.errors.conflict, 409)
  const questions = new Map(
    previous.items.map((question) => [question.id, question])
  )
  for (const question of next.items) {
    const existing = questions.get(question.id)
    if (existing && JSON.stringify(existing) !== JSON.stringify(question))
      throw new FoundationsError(messages.errors.conflict, 409)
    questions.set(question.id, question)
  }
  return {
    ...previous,
    items: [...questions.values()],
    nextCursor: next.nextCursor,
  }
}
function createSubmission(
  state: WorkspaceState,
  limit: number
): ReadingCheckRequest {
  const page = state.page
  if (!page) throw new FoundationsError(messages.errors.choose, 400)
  const checked = new Set(
    state.results.flatMap((result) =>
      result.items.map((item) => item.questionId)
    )
  )
  const payload: ReadingCheckRequest = {
    passageVersion: page.passageVersion,
    locale: page.requestedLocale,
    answers: [],
  }
  for (const question of page.items) {
    const index = state.selections[question.id]
    if (index === undefined || checked.has(question.id)) continue
    if (
      !Number.isInteger(index) ||
      index < 0 ||
      index >= question.options.length
    )
      throw new FoundationsError(messages.errors.invalid, 400)
    const answer = {
      questionId: question.id,
      selectedOptionIndex: index,
      version: question.version,
      translationLocale: question.translationLocale,
      translationVersion: question.translationVersion,
    }
    const candidate = { ...payload, answers: [...payload.answers, answer] }
    if (payload.answers.length >= limit) break
    if (readingRequestBytes(candidate) > 32 * 1024) {
      if (payload.answers.length === 0)
        throw new ReadingError(messages.errors.singleOversized, 413)
      break
    }
    payload.answers.push(answer)
  }
  if (payload.answers.length === 0)
    throw new FoundationsError(messages.errors.choose, 400)
  return payload
}

export function useReadingWorkspace(
  language: string,
  locale: string,
  code: string
) {
  const [state, setState] = useState<WorkspaceState>(() => emptyWorkspace(0))
  const saved = useRef(state)
  const active = useRef<AbortController | null>(null)
  const retryAfter = useRef<number | undefined>(undefined)
  const checkLimit = useRef(100)
  const pending = useRef<{
    page: ReadingQuestionPage
    payload: ReadingCheckRequest
  } | null>(null)
  const update = useCallback(
    (change: (previous: WorkspaceState) => WorkspaceState) => {
      saved.current = change(saved.current)
      setState(saved.current)
    },
    []
  )
  const readFresh = useCallback(
    async (controller: AbortController, notice: string | null = null) => {
      pending.current = null
      update((previous) => ({
        ...emptyWorkspace(previous.generation + 1),
        notice,
      }))
      const detail = await getReadingPassage(
        language,
        code,
        locale,
        controller.signal
      )
      if (controller.signal.aborted) return
      update((previous) => ({
        ...previous,
        detail,
        phase: detail.passage.canPractice ? "loading-questions" : "ready",
      }))
      if (!detail.passage.canPractice) return
      const firstPage = await getReadingQuestions(
        language,
        detail,
        locale,
        null,
        controller.signal
      )
      if (controller.signal.aborted) return
      const page = mergeQuestions(
        { ...firstPage, items: [], nextCursor: null },
        firstPage
      )
      update((previous) => ({
        ...previous,
        phase: "ready",
        page,
        questionId: page.items[0]?.id ?? null,
      }))
    },
    [language, code, locale, update]
  )

  const handleFailure = useCallback(
    async (
      value: unknown,
      controller: AbortController,
      action: RetryAction
    ) => {
      if (controller.signal.aborted) return
      const error = normalizeReadingError(value)
      retryAfter.current = error.retryAt
      if (error.status === 409) {
        try {
          await readFresh(controller, messages.updated)
          return
        } catch (latest) {
          if (controller.signal.aborted) return
          const problem = normalizeReadingError(latest)
          retryAfter.current = problem.retryAt
          update((previous) => ({
            ...emptyWorkspace(previous.generation + 1),
            phase: "error",
            error: problem,
            notice: messages.updated,
          }))
          return
        }
      }
      if (error.status === 404) {
        pending.current = null
        update((previous) => ({
          ...emptyWorkspace(previous.generation + 1),
          phase: "error",
          error,
        }))
        return
      }
      let retryAction = action
      let problem = error
      if (error.status === 413 && action === "check") {
        const count = pending.current?.payload.answers.length ?? 0
        checkLimit.current = Math.max(1, Math.floor(count / 2))
        pending.current = null
        if (count <= 1) {
          retryAction = "reload"
          problem = new ReadingError(
            messages.errors.singleOversized,
            413,
            error.retryAt,
            error.traceId
          )
        }
      }
      update((previous) => ({
        ...previous,
        phase: "error",
        error: problem,
        retryAction,
      }))
    },
    [readFresh, update]
  )

  useEffect(() => {
    const controller = new AbortController()
    active.current = controller
    void readFresh(controller)
      .catch((error: unknown) => handleFailure(error, controller, "reload"))
      .finally(() => {
        if (active.current === controller) active.current = null
      })
    return () => {
      active.current?.abort()
      active.current = null
      pending.current = null
    }
  }, [readFresh, handleFailure])

  function begin(): AbortController | null {
    if (
      active.current ||
      (retryAfter.current && retryAfter.current > Date.now())
    )
      return null
    const controller = new AbortController()
    active.current = controller
    return controller
  }
  async function reload() {
    const controller = begin()
    if (!controller) return
    try {
      await readFresh(controller)
    } catch (error) {
      await handleFailure(error, controller, "reload")
    } finally {
      if (active.current === controller) active.current = null
    }
  }
  async function loadMore() {
    const snapshot = saved.current
    if (!snapshot.page?.nextCursor || !snapshot.detail) return
    const controller = begin()
    if (!controller) return
    update((previous) => ({ ...previous, phase: "loading-more", error: null }))
    try {
      const next = await getReadingQuestions(
        language,
        snapshot.detail,
        locale,
        snapshot.page.nextCursor,
        controller.signal
      )
      if (controller.signal.aborted) return
      const page = mergeQuestions(snapshot.page, next)
      update((previous) => ({
        ...previous,
        phase: "ready",
        page,
        questionId: previous.questionId ?? page.items[0]?.id ?? null,
      }))
    } catch (error) {
      await handleFailure(error, controller, "more")
    } finally {
      if (active.current === controller) active.current = null
    }
  }
  async function check() {
    const snapshot = saved.current
    if (!snapshot.page) return
    const controller = begin()
    if (!controller) return
    update((previous) => ({
      ...previous,
      phase: "checking",
      error: null,
      notice: null,
    }))
    try {
      const operation = pending.current ?? {
        page: snapshot.page,
        payload: createSubmission(snapshot, checkLimit.current),
      }
      pending.current = operation
      const result = await checkReadingAnswers(
        language,
        code,
        operation.page,
        operation.payload,
        controller.signal
      )
      if (controller.signal.aborted) return
      pending.current = null
      update((previous) => ({
        ...previous,
        phase: "ready",
        results: [...previous.results, result],
        questionId: result.items[0]?.questionId ?? previous.questionId,
      }))
    } catch (error) {
      await handleFailure(error, controller, "check")
    } finally {
      if (active.current === controller) active.current = null
    }
  }
  function select(questionId: string, index: number) {
    if (
      active.current ||
      saved.current.results.some((result) =>
        result.items.some((item) => item.questionId === questionId)
      )
    )
      return
    const question = saved.current.page?.items.find(
      (item) => item.id === questionId
    )
    if (
      !question ||
      index < 0 ||
      index >= question.options.length ||
      !Number.isInteger(index)
    )
      return
    pending.current = null
    update((previous) => ({
      ...previous,
      selections: { ...previous.selections, [questionId]: index },
    }))
  }
  function navigate(questionId: string) {
    if (
      !active.current &&
      saved.current.page?.items.some((item) => item.id === questionId)
    )
      update((previous) => ({ ...previous, questionId }))
  }
  function retryPractice() {
    if (active.current) return
    pending.current = null
    update((previous) => ({
      ...previous,
      phase: "ready",
      selections: {},
      results: [],
      questionId: previous.page?.items[0]?.id ?? null,
      error: previous.error?.retryAt ? previous.error : null,
      notice: null,
    }))
  }
  function retry() {
    if (state.error?.status === 400) return reload()
    if (state.retryAction === "check") return check()
    if (state.retryAction === "more") return loadMore()
    return reload()
  }
  return {
    ...state,
    select,
    navigate,
    check,
    loadMore,
    reload,
    retryPractice,
    retry,
    busy: state.phase !== "ready" && state.phase !== "error",
  }
}
