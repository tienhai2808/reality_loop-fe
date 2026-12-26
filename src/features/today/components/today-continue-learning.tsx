"use client"

import Link from "next/link"
import { useState } from "react"
import {
  ArrowRight,
  BookOpenText,
  BookText,
  ChevronDown,
  Headphones,
  Languages,
  TextQuote,
} from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { cn } from "@/lib/utils"
import { TopicTime } from "@/features/learning-topics/components/topic-progress"
import {
  todayPracticeKindSchema,
  type TodayContinueCard,
  type TodayPracticeKind,
} from "../api/today-schemas"
import {
  todayHistoryHref,
  todayPracticeLabels,
  todaySessionHref,
} from "../model/today-routing"

const kindIcons: Record<TodayPracticeKind, typeof Languages> = {
  WritingSystem: Languages,
  Grammar: TextQuote,
  LearningTopic: BookOpenText,
  Listening: Headphones,
  Reading: BookText,
}

export function TodayContinueLearning({
  profileId,
  cards,
  hasMore,
}: {
  profileId: string
  cards: TodayContinueCard[]
  hasMore: boolean
}) {
  const [moreOpen, setMoreOpen] = useState(false)

  return (
    <section aria-labelledby="today-continue" className="space-y-3">
      <h2 id="today-continue" className="text-lg font-semibold tracking-tight">
        Tiếp tục học
      </h2>
      {cards.length ? (
        <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-surface">
          {cards.map((card) => (
            <ContinueCard
              key={`${card.kind}:${card.id}`}
              profileId={profileId}
              card={card}
            />
          ))}
        </ul>
      ) : (
        <div className="rounded-lg border border-dashed border-border/80 p-5 text-sm leading-6 text-muted-foreground">
          Bạn không có bài luyện còn dở. Mở khu Học để chọn nội dung muốn luyện.
        </div>
      )}
      {hasMore ? (
        <div className="rounded-lg border border-border bg-surface-subtle/50">
          <button
            type="button"
            aria-expanded={moreOpen}
            aria-controls="today-more-sessions"
            onClick={() => setMoreOpen((prev) => !prev)}
            className="flex min-h-11 w-full items-center justify-between gap-3 px-4 py-2.5 text-left text-sm font-medium text-foreground outline-none transition-colors hover:text-primary focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span>Các bài đang luyện khác</span>
            <ChevronDown
              className={cn(
                "size-4 shrink-0 text-muted-foreground transition-transform duration-200",
                moreOpen && "rotate-180 text-foreground"
              )}
              aria-hidden="true"
            />
          </button>
          <AnimatePresence initial={false}>
            {moreOpen ? (
              <motion.nav
                id="today-more-sessions"
                aria-label="Lịch sử các bài chưa hoàn thành"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.18, ease: "easeOut" }}
                className="overflow-hidden border-t border-border/60"
              >
                <div className="grid gap-1.5 p-3 sm:grid-cols-2">
                  {todayPracticeKindSchema.options.map((kind) => {
                    const Icon = kindIcons[kind]
                    return (
                      <Link
                        key={kind}
                        className="group flex min-h-10 items-center justify-between gap-2 rounded-md px-3 py-2 text-sm font-medium text-foreground outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
                        href={todayHistoryHref(profileId, kind)}
                      >
                        <span className="inline-flex items-center gap-2">
                          <Icon
                            className="size-4 text-muted-foreground group-hover:text-primary"
                            aria-hidden="true"
                          />
                          <span>{todayPracticeLabels[kind]}</span>
                        </span>
                        <ArrowRight
                          className="size-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
                          aria-hidden="true"
                        />
                      </Link>
                    )
                  })}
                </div>
              </motion.nav>
            ) : null}
          </AnimatePresence>
        </div>
      ) : null}
    </section>
  )
}
function ContinueCard({
  profileId,
  card,
}: {
  profileId: string
  card: TodayContinueCard
}) {
  const label = todayPracticeLabels[card.kind]
  const Icon = kindIcons[card.kind]
  const name =
    card.scopeName ??
    (card.kind === "Grammar" && card.scopeId === null && card.scopeCode === null
      ? "Luyện tổng hợp"
      : label)
  const percent = Math.round(
    (card.answeredCount / Math.max(card.questionCount, 1)) * 100
  )
  return (
    <li>
      <Link
        href={todaySessionHref(profileId, card)}
        className="group flex min-w-0 items-center justify-between gap-4 px-4 py-4 outline-none transition-colors hover:bg-surface-subtle focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:px-5"
        aria-label={`Tiếp tục ${label.toLowerCase()}: ${name}`}
      >
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full border border-border/80 bg-surface-subtle px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
              <Icon className="size-3 shrink-0" aria-hidden="true" />
              <span>{label}</span>
            </span>
            <h3 className="break-words text-base font-medium text-foreground transition-colors group-hover:text-primary">
              {name}
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            <div
              role="progressbar"
              aria-label={`Tiến độ bài ${name}`}
              aria-valuemin={0}
              aria-valuemax={card.questionCount}
              aria-valuenow={card.answeredCount}
              className="h-1.5 w-36 overflow-hidden rounded-full bg-muted sm:w-48"
            >
              <div
                className="h-full rounded-full bg-primary transition-[width] duration-300 ease-out motion-reduce:transition-none"
                style={{ width: `${percent}%` }}
              />
            </div>
            <p className="text-xs tabular-nums text-muted-foreground">
              {card.answeredCount}/{card.questionCount} câu · Còn{" "}
              {card.unansweredCount} câu
            </p>
          </div>
          <p className="text-xs text-muted-foreground">
            Lần lưu gần nhất: <TopicTime value={card.updatedAt} />
          </p>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1.5 text-sm font-medium text-primary">
          <span className="hidden sm:inline">Tiếp tục</span>
          <ArrowRight
            className="size-4 transition-transform group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        </span>
      </Link>
    </li>
  )
}
