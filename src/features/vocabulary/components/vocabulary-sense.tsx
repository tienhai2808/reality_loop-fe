import { cn } from "@/lib/utils"
import { languageLabel } from "@/features/learning-profile/lib/language-options"
import type { ReactNode } from "react"
import type {
  VocabularySenseDto,
  VocabularySenseSummaryDto,
} from "../api/vocabulary-schemas"
import { partOfSpeechLabels } from "../lib/vocabulary-labels"

export function VocabularyMeaning({
  sense,
  muted = false,
}: {
  sense: VocabularySenseSummaryDto
  muted?: boolean
}) {
  return (
    <div className="space-y-1">
      {sense.meaning !== null ? (
        <p
          lang={sense.translationLocale ?? undefined}
          className={cn(
            "whitespace-pre-line break-words text-sm leading-6",
            muted ? "text-muted-foreground" : "text-foreground"
          )}
        >
          {sense.meaning}
        </p>
      ) : (
        <p className="text-sm leading-6 text-muted-foreground">
          Chưa có bản dịch.
        </p>
      )}
      {sense.isTranslationFallback && sense.translationLocale !== null ? (
        <p className="text-xs leading-5 text-muted-foreground">
          Bản dịch: {languageLabel(sense.translationLocale)}
        </p>
      ) : null}
    </div>
  )
}

export function VocabularySenseItem({
  sense,
  actions,
}: {
  sense: VocabularySenseDto
  actions?: ReactNode
}) {
  return (
    <li className="space-y-2.5 py-4 pl-2 marker:text-sm marker:font-medium marker:text-muted-foreground">
      <div>
        <span className="inline-flex items-center rounded-full border border-border/80 bg-surface-subtle px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
          {partOfSpeechLabels[sense.partOfSpeech]}
        </span>
      </div>
      <VocabularyMeaning sense={sense} />
      {sense.usageNote !== null ? (
        <div className="space-y-1 rounded-r-md border-l-2 border-primary/60 bg-surface-subtle p-3.5">
          <p className="text-xs font-semibold text-foreground">
            Lưu ý khi dùng
          </p>
          <p
            lang={sense.translationLocale ?? undefined}
            className="whitespace-pre-line break-words text-sm leading-6 text-muted-foreground"
          >
            {sense.usageNote}
          </p>
        </div>
      ) : null}
      {actions}
    </li>
  )
}
