"use client"

import { useState } from "react"
import { ChevronDown, Languages } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import type { ReadingPassageDetail } from "../api/reading-schemas"
import { readingMessages as messages, readingLocaleName } from "../messages"

export function ReadingTranslationNote({
  locale,
  fallback,
}: {
  locale: string | null
  fallback: boolean
}) {
  if (!fallback) return null
  return (
    <p className="text-xs leading-5 text-muted-foreground">
      {locale
        ? messages.fallback(readingLocaleName(locale))
        : messages.nativeFallback}
    </p>
  )
}
export function ReadingContent({
  detail,
  language,
}: {
  detail: Pick<ReadingPassageDetail, "body" | "translatedBody" | "notes"> & {
    passage: Pick<
      ReadingPassageDetail["passage"],
      "nativeTitle" | "translationLocale" | "isTranslationFallback"
    >
  }
  language: string
}) {
  const [translation, setTranslation] = useState(false)
  const [notesOpen, setNotesOpen] = useState(false)
  const isJa = language === "ja"
  const translationLocale = detail.passage.translationLocale
  const isTranslationJa = translationLocale === "ja"

  return (
    <article
      id="reading-passage"
      className="scroll-mt-20 space-y-5 rounded-lg border border-border bg-surface p-5 sm:p-6 lg:p-7"
    >
      <header className="space-y-1.5">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {messages.original}
        </p>
        <h2
          lang={language}
          className={cn(
            "text-xl font-semibold leading-relaxed text-foreground",
            isJa && "font-ja"
          )}
        >
          {detail.passage.nativeTitle}
        </h2>
      </header>
      <p
        lang={language}
        className={cn(
          "whitespace-pre-wrap text-lg leading-[1.9] text-foreground [overflow-wrap:break-word] sm:text-xl",
          isJa && "font-ja"
        )}
      >
        {detail.body}
      </p>
      {detail.translatedBody !== null ? (
        <section className="space-y-3 border-t border-border pt-4">
          <Button
            variant="outline"
            size="sm"
            aria-expanded={translation}
            aria-controls="reading-translation"
            onClick={() => setTranslation((value) => !value)}
          >
            <Languages
              className="size-4 shrink-0 text-muted-foreground"
              aria-hidden="true"
            />
            <span>
              {translation
                ? messages.hideTranslation
                : messages.showTranslation}
            </span>
          </Button>
          <AnimatePresence initial={false}>
            {translation ? (
              <motion.div
                id="reading-translation"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.18, ease: "easeOut" }}
                className="overflow-hidden"
              >
                <div className="space-y-2.5 rounded-lg border border-border/80 bg-surface-subtle/60 p-4">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    {messages.translation}
                    {translationLocale
                      ? ` · ${readingLocaleName(translationLocale)}`
                      : ""}
                  </h3>
                  <ReadingTranslationNote
                    locale={translationLocale}
                    fallback={detail.passage.isTranslationFallback}
                  />
                  <p
                    lang={translationLocale ?? undefined}
                    className={cn(
                      "whitespace-pre-wrap text-base leading-8 text-foreground/95 [overflow-wrap:break-word]",
                      isTranslationJa && "font-ja"
                    )}
                  >
                    {detail.translatedBody}
                  </p>
                </div>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </section>
      ) : null}
      {detail.notes?.trim() ? (
        <section
          aria-labelledby="reading-notes-heading"
          className="rounded-lg border border-border/60 bg-surface-subtle"
        >
          <button
            type="button"
            id="reading-notes-heading"
            aria-expanded={notesOpen}
            aria-controls="reading-notes-content"
            onClick={() => setNotesOpen((prev) => !prev)}
            className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-sm font-semibold tracking-tight text-foreground outline-none transition-colors hover:text-primary focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span>{messages.notes}</span>
            <ChevronDown
              className={cn(
                "size-4 shrink-0 text-muted-foreground transition-transform duration-200",
                notesOpen && "rotate-180 text-foreground"
              )}
              aria-hidden="true"
            />
          </button>
          <AnimatePresence initial={false}>
            {notesOpen ? (
              <motion.div
                id="reading-notes-content"
                role="region"
                aria-labelledby="reading-notes-heading"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.18, ease: "easeOut" }}
                className="overflow-hidden border-t border-border/40"
              >
                <div className="px-4 pb-4 pt-3">
                  <p
                    lang={translationLocale ?? undefined}
                    className={cn(
                      "whitespace-pre-wrap text-sm leading-7 text-muted-foreground [overflow-wrap:break-word]",
                      isTranslationJa && "font-ja"
                    )}
                  >
                    {detail.notes}
                  </p>
                </div>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </section>
      ) : null}
    </article>
  )
}
