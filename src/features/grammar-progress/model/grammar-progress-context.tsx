"use client"

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react"
import {
  FoundationsError,
  normalizeFoundationsError,
} from "@/features/language-foundations/api/language-foundations-errors"
import type { ItemOperation } from "@/features/learning-progress/hooks/use-writing-progress"
import { useCatalogResource } from "@/features/language-foundations/hooks/use-catalog"
import {
  getGrammarPointProgress,
  getGrammarProgressSummary,
  recordGrammarPointProgress,
} from "../api/grammar-progress-api"
import type {
  GrammarPointProgress,
  GrammarProgressAction,
} from "../api/grammar-progress-schemas"

function useGrammarProgressState(profileId: string) {
  const records = useRef(new Map<string, GrammarPointProgress>())
  const locks = useRef(new Map<string, AbortController>())
  const operationsRef = useRef(new Map<string, ItemOperation>())
  const [entries, setEntries] = useState<Map<string, GrammarPointProgress>>(
    () => new Map()
  )
  const [operations, setOperations] = useState<Map<string, ItemOperation>>(
    () => new Map()
  )
  const [revision, setRevision] = useState(0)
  const accept = useCallback((values: GrammarPointProgress[]) => {
    for (const value of values) {
      const previous = records.current.get(value.grammarPointId)
      if (!previous || value.version >= previous.version)
        records.current.set(value.grammarPointId, value)
    }
    setEntries(new Map(records.current))
  }, [])
  const acceptPage = useCallback(
    (values: GrammarPointProgress[]) =>
      accept(
        values.filter((value) => !locks.current.has(value.grammarPointId))
      ),
    [accept]
  )
  const update = useCallback((id: string, operation: ItemOperation) => {
    operationsRef.current.set(id, operation)
    setOperations(new Map(operationsRef.current))
  }, [])
  useEffect(() => {
    const active = locks.current
    return () => {
      for (const controller of active.values()) controller.abort()
      active.clear()
    }
  }, [])
  const loadItem = useCallback(
    async (id: string, force = false) => {
      const previous = operationsRef.current.get(id)
      const saved = records.current.get(id)
      if (
        locks.current.has(id) ||
        (previous?.error?.retryAt && previous.error.retryAt > Date.now())
      )
        return
      if (!force && records.current.has(id) && !previous?.requiresRead) return
      const controller = new AbortController()
      locks.current.set(id, controller)
      update(id, { status: "reading", error: null })
      try {
        const value = await getGrammarPointProgress(
          profileId,
          id,
          controller.signal
        )
        if (!controller.signal.aborted) {
          accept([value])
          update(id, { status: "idle", error: null })
          if (
            previous?.requiresRead ||
            (saved &&
              (saved.version !== value.version ||
                saved.status !== value.status))
          )
            setRevision((revision) => revision + 1)
        }
      } catch (value) {
        if (!controller.signal.aborted)
          update(id, {
            status: "idle",
            error: normalizeFoundationsError(value),
            requiresRead: true,
          })
      } finally {
        if (locks.current.get(id) === controller) locks.current.delete(id)
      }
    },
    [profileId, accept, update]
  )
  const record = useCallback(
    async (id: string, action: GrammarProgressAction) => {
      const previous = operationsRef.current.get(id)
      const progress = records.current.get(id)
      if (
        !progress ||
        locks.current.has(id) ||
        previous?.requiresRead ||
        (previous?.error?.retryAt && previous.error.retryAt > Date.now())
      )
        return
      const controller = new AbortController()
      locks.current.set(id, controller)
      update(id, { status: "saving", error: null })
      try {
        const value = await recordGrammarPointProgress(
          profileId,
          id,
          { action, version: progress.version },
          controller.signal
        )
        if (controller.signal.aborted) return
        accept([value])
        update(id, { status: "idle", error: null, notice: "Đã lưu tiến độ." })
        setRevision((value) => value + 1)
      } catch (value) {
        if (controller.signal.aborted) return
        const error = normalizeFoundationsError(value)
        if (
          error.status === 409 ||
          error.status === null ||
          error.status >= 500
        ) {
          if (error.retryAt && error.retryAt > Date.now()) {
            update(id, { status: "idle", error, requiresRead: true })
            return
          }
          update(id, { status: "reading", error: null })
          try {
            const latest = await getGrammarPointProgress(
              profileId,
              id,
              controller.signal
            )
            if (controller.signal.aborted) return
            accept([latest])
            update(id, {
              status: "idle",
              error: error.retryAt
                ? new FoundationsError(
                    "Hãy đợi trước khi ghi thêm lượt học.",
                    error.status,
                    error.retryAt,
                    error.traceId
                  )
                : null,
              notice:
                error.status === 409
                  ? "Tiến độ đã đổi ở phiên khác. Hãy xem trạng thái mới nhất trước khi thao tác."
                  : "Chưa xác nhận được thao tác. Hãy xem tiến độ đã lưu trước khi thử lại.",
            })
            setRevision((value) => value + 1)
          } catch (readError) {
            if (!controller.signal.aborted) {
              const latestError = normalizeFoundationsError(readError)
              update(id, {
                status: "idle",
                error: new FoundationsError(
                  "Chưa xác nhận được tiến độ. Hãy tải lại trước khi ghi thêm lượt học.",
                  latestError.status,
                  Math.max(error.retryAt ?? 0, latestError.retryAt ?? 0) ||
                    undefined,
                  latestError.traceId ?? error.traceId
                ),
                requiresRead: true,
              })
            }
          }
        } else {
          update(id, { status: "idle", error, requiresRead: true })
          if (error.status === 404) setRevision((value) => value + 1)
        }
      } finally {
        if (locks.current.get(id) === controller) locks.current.delete(id)
      }
    },
    [profileId, accept, update]
  )
  const summaryFailure = useRef<FoundationsError | null>(null)
  const summaryLoader = useCallback(
    async (signal: AbortSignal) => {
      if (
        summaryFailure.current?.retryAt &&
        summaryFailure.current.retryAt > Date.now()
      )
        throw summaryFailure.current
      try {
        const value = await getGrammarProgressSummary(profileId, signal)
        summaryFailure.current = null
        return value
      } catch (error) {
        if (!signal.aborted)
          summaryFailure.current = normalizeFoundationsError(error)
        throw error
      }
    },
    [profileId]
  )
  const summary = useCatalogResource(
    `grammar-summary:${profileId}:${revision}`,
    summaryLoader
  )
  return {
    profileId,
    entries,
    operations,
    revision,
    summary,
    acceptPage,
    loadItem,
    record,
  }
}
const Context = createContext<ReturnType<
  typeof useGrammarProgressState
> | null>(null)
export function GrammarProgressProvider({
  profileId,
  children,
}: {
  profileId: string
  children: ReactNode
}) {
  const value = useGrammarProgressState(profileId)
  return <Context.Provider value={value}>{children}</Context.Provider>
}
export function useGrammarProgress() {
  return useContext(Context)
}
