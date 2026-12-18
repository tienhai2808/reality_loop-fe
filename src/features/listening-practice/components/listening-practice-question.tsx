"use client"

import type { ComponentProps } from "react"
import { cn } from "@/lib/utils"
import { PracticeQuestion } from "@/features/writing-system-practice/components/practice-question"
import {
  PronunciationAudioButton,
  isPlayableAudioUrl,
} from "@/features/language-foundations/components/audio/pronunciation-audio-button"
import type { ListeningPracticeItem } from "../api/listening-practice-schemas"

export function ListeningPracticeQuestion({
  item,
  language,
  count,
  scope,
  ...props
}: {
  item: ListeningPracticeItem
  language: string
  count: number
  scope: string
} & Pick<
  ComponentProps<typeof PracticeQuestion>,
  "disabled" | "reviewOnly" | "onSubmit" | "onNext" | "onPrevious" | "nextLabel"
>) {
  const answered = item.answeredAt !== null
  const isJa = language === "ja"
  return (
    <PracticeQuestion
      {...props}
      question={item}
      questionCount={count}
      presentation={{
        instruction: "Nghe và chọn cách viết đúng",
        optionLanguage: language,
        prompt: (
          <div className="space-y-3 rounded-lg border border-border/80 bg-surface-subtle/50 p-4">
            <p className="text-sm leading-6 text-muted-foreground">
              Nghe âm thanh, rồi chọn đáp án đúng. Bạn có thể nghe lại nhiều lần.
            </p>
            {isPlayableAudioUrl(item.audioUrl) ? (
              <PronunciationAudioButton
                url={item.audioUrl}
                label={`Câu ${item.position + 1}`}
                scope={`${scope}:${item.id}`}
                purpose="listening"
              />
            ) : (
              <p role="alert" className="text-sm text-destructive">
                Âm thanh của câu này hiện không phát được. Bạn có thể rời bài và
                tiếp tục sau.
              </p>
            )}
          </div>
        ),
        explanation: answered ? (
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
              <dt className="text-xs text-muted-foreground">Nội dung</dt>
              <dd
                lang={language}
                className={cn(
                  "mt-0.5 whitespace-pre-wrap break-words font-medium text-foreground",
                  isJa && "font-ja"
                )}
              >
                {item.displayText}
              </dd>
            </div>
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
            {item.reading !== null ? (
              <div>
                <dt className="text-xs text-muted-foreground">Cách đọc</dt>
                <dd
                  lang={language}
                  className={cn(
                    "mt-0.5 font-medium text-foreground",
                    isJa && "font-ja"
                  )}
                >
                  {item.reading}
                </dd>
              </div>
            ) : null}
          </dl>
        ) : null,
      }}
    />
  )
}
