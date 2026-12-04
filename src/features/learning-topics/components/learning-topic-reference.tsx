"use client"

import { useCallback, useEffect, useState } from "react"
import { Search, X } from "lucide-react"
import { cn } from "@/lib/utils"
import { Input } from "@/components/ui/input"
import { useCatalogPage } from "@/features/language-foundations/hooks/use-catalog"
import {
  CatalogFeedback,
  CatalogLoading,
  ContentUnavailable,
} from "@/features/language-foundations/components/catalog-feedback"
import { PronunciationAudioButton } from "@/features/language-foundations/components/audio/pronunciation-audio-button"
import { listLearningTopicItems } from "../api/learning-topics-api"

export function LearningTopicReference({
  language,
  topicCode,
}: {
  language: string
  topicCode: string
}) {
  const [query, setQuery] = useState("")
  const loader = useCallback(
    (after: string | null, signal: AbortSignal) =>
      listLearningTopicItems(language, topicCode, after, signal),
    [language, topicCode]
  )
  const page = useCatalogPage(
    `topic-reference:${language}:${topicCode}:100`,
    loader
  )
  useEffect(() => {
    if (
      page.status === "ready" &&
      page.data.nextCursor &&
      !page.loadingMore &&
      !page.error
    )
      void page.loadMore()
  }, [page])

  const items = page.data?.items ?? []
  const normalized = query.trim().toLowerCase()
  const filtered = normalized
    ? items.filter(
        (item) =>
          item.displayText.toLowerCase().includes(normalized) ||
          item.term.toLowerCase().includes(normalized) ||
          item.reading.toLowerCase().includes(normalized) ||
          item.alternativeReadings.some((alt) =>
            alt.toLowerCase().includes(normalized)
          )
      )
    : items

  return (
    <section className="min-w-0 space-y-4" aria-label="Bảng tra cứu">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">Bảng tra cứu</h2>
        {items.length ? (
          <span className="text-xs tabular-nums text-muted-foreground">
            {normalized
              ? `Hiển thị ${filtered.length}/${items.length} mục`
              : `${items.length} mục`}
          </span>
        ) : null}
      </div>
      {page.status === "loading" ? (
        <CatalogLoading label="Đang tải bảng tra cứu…" />
      ) : null}
      {page.error?.status === 404 ? (
        <ContentUnavailable title="Chưa có bảng tra cứu">
          Nội dung này hiện không có.
        </ContentUnavailable>
      ) : (
        <CatalogFeedback
          error={page.error}
          onRetry={() =>
            void (page.data?.nextCursor && page.error?.status !== 400
              ? page.loadMore()
              : page.reload())
          }
        />
      )}
      {page.status === "ready" && !items.length ? (
        <ContentUnavailable title="Bảng tra cứu đang được bổ sung">
          Chưa có mục nào được xuất bản.
        </ContentUnavailable>
      ) : null}
      {items.length && page.error?.status !== 404 ? (
        <>
          <div className="relative max-w-sm">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Tìm theo giá trị, từ hoặc cách đọc…"
              aria-label="Tìm trong bảng tra cứu"
              className="pl-9 pr-9"
            />
            {query ? (
              <button
                type="button"
                aria-label="Xóa từ khóa tìm kiếm"
                onClick={() => setQuery("")}
                className="absolute right-2 top-1/2 inline-flex size-6 -translate-y-1/2 items-center justify-center rounded-sm text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            ) : null}
          </div>
          {!filtered.length ? (
            <ContentUnavailable title="Không tìm thấy mục phù hợp">
              Thử từ khóa khác hoặc xóa bộ lọc tìm kiếm.
            </ContentUnavailable>
          ) : (
            <div
              className="overflow-x-auto rounded-lg border border-border bg-surface"
              tabIndex={0}
              role="region"
              aria-label="Bảng từ và cách đọc"
            >
              <table className="w-full min-w-[34rem] text-left text-sm">
                <caption className="sr-only">
                  Các mục và cách đọc của chủ đề
                </caption>
                <thead className="border-b border-border bg-surface-subtle text-xs text-muted-foreground">
                  <tr>
                    {[
                      "Giá trị / biểu thức",
                      "Từ / cụm từ",
                      "Cách đọc",
                      "Âm thanh",
                    ].map((label) => (
                      <th
                        key={label}
                        scope="col"
                        className="px-4 py-3 font-medium"
                      >
                        {label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filtered.map((item) => (
                    <tr
                      key={item.id}
                      className="align-top transition-colors hover:bg-surface-subtle/60"
                    >
                      <th
                        scope="row"
                        className="max-w-64 whitespace-pre-wrap break-words px-4 py-3 font-medium text-foreground"
                      >
                        {item.displayText}
                      </th>
                      <td
                        lang={language}
                        className={cn(
                          "max-w-64 whitespace-pre-wrap break-words px-4 py-3 text-lg",
                          language === "ja" && "font-ja"
                        )}
                      >
                        {item.term}
                      </td>
                      <td
                        lang={language}
                        className={cn(
                          "max-w-64 space-y-2 whitespace-pre-wrap break-words px-4 py-3",
                          language === "ja" && "font-ja"
                        )}
                      >
                        <p className="font-medium text-foreground">
                          {item.reading}
                        </p>
                        {item.alternativeReadings.length ? (
                          <div className="space-y-1">
                            <span
                              lang={undefined}
                              className="block text-xs text-muted-foreground"
                            >
                              Cách đọc khác
                            </span>
                            <ul className="flex flex-wrap gap-1.5">
                              {item.alternativeReadings.map(
                                (reading, index) => (
                                  <li
                                    key={`${item.id}:${index}`}
                                    className="rounded-md border border-border/80 bg-surface-subtle px-2 py-0.5 text-xs"
                                  >
                                    {reading}
                                  </li>
                                )
                              )}
                            </ul>
                          </div>
                        ) : null}
                      </td>
                      <td className="px-4 py-3">
                        <PronunciationAudioButton
                          url={item.audioUrl}
                          label={item.reading}
                          scope={`topic:${language}:${topicCode}:${item.id}`}
                          compact
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {page.loadingMore ? (
            <CatalogLoading label="Đang tải thêm mục tra cứu…" />
          ) : null}
        </>
      ) : null}
    </section>
  )
}
