import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { cn } from "@/lib/utils"
import { PronunciationAudioButton } from "@/features/language-foundations/components/audio/pronunciation-audio-button"
import type {
  PartOfSpeech,
  VocabularyEntrySummaryDto,
} from "../api/vocabulary-schemas"
import { partOfSpeechLabels, vocabularyListHref } from "../lib/vocabulary-labels"
import { VocabularyMeaning } from "./vocabulary-sense"

export function VocabularyRow({
  entry,
  partOfSpeech,
  selected,
}: {
  entry: VocabularyEntrySummaryDto
  partOfSpeech?: PartOfSpeech
  selected: boolean
}) {
  const isJa = entry.languageCode === "ja"
  return (
    <div
      className={cn(
        "group flex min-w-0 items-center justify-between gap-3 rounded-md px-3 py-3 transition-colors hover:bg-muted/80",
        selected && "bg-muted"
      )}
    >
      <Link
        id={`word-${entry.code}`}
        href={vocabularyListHref(partOfSpeech, entry.code)}
        scroll={false}
        aria-current={selected ? "page" : undefined}
        className="flex min-w-0 flex-1 items-center justify-between gap-3 rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <h2
              lang={entry.languageCode}
              className={cn(
                "break-words text-lg font-semibold leading-snug text-foreground transition-colors group-hover:text-primary",
                isJa && "font-ja"
              )}
            >
              {entry.term}
            </h2>
            {entry.reading !== null ? (
              <p
                lang={entry.languageCode}
                className={cn(
                  "break-words text-sm leading-6 text-muted-foreground",
                  isJa && "font-ja"
                )}
              >
                {entry.reading}
              </p>
            ) : null}
            {entry.primarySense ? (
              <span className="inline-flex items-center rounded-full border border-border/80 bg-surface-subtle px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                {partOfSpeechLabels[entry.primarySense.partOfSpeech]}
              </span>
            ) : null}
          </div>
          {entry.primarySense ? (
            <VocabularyMeaning sense={entry.primarySense} muted />
          ) : (
            <p className="text-sm leading-6 text-muted-foreground">
              Chưa có nghĩa tóm tắt.
            </p>
          )}
        </div>
        {!entry.audioUrl ? (
          <ArrowRight
            className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
            aria-hidden="true"
          />
        ) : null}
      </Link>
      {entry.audioUrl ? (
        <div className="shrink-0">
          <PronunciationAudioButton
            url={entry.audioUrl}
            label={entry.reading ?? entry.term}
            scope={`vocabulary:${entry.languageCode}:${entry.id}`}
            compact
          />
        </div>
      ) : null}
    </div>
  )
}
