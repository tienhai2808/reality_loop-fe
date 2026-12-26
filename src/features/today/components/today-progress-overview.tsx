import { ReadingProgressSummaryView } from "@/features/reading/components/reading-progress"
import { readingHistoryHref } from "@/features/reading/model/reading-practice-context"
import { readingMessages } from "@/features/reading/messages"
import Link from "next/link"
import {
  ArrowRight,
  BookOpenText,
  BookText,
  Headphones,
  History,
  Languages,
  TextQuote,
} from "lucide-react"
import { buttonVariants } from "@/components/ui/button"
import {
  TopicStatistics,
  TopicTime,
} from "@/features/learning-topics/components/topic-progress"
import type {
  TodayCatalogProgress,
  TodayOverview,
  TodayPracticeProgress,
} from "../api/today-schemas"
import { topicHistoryHref } from "@/features/learning-topics/model/topic-practice-context"

export function TodayProgressOverview({
  progress,
  languageEnabled,
}: {
  progress: TodayOverview["progress"]
  languageEnabled: boolean
}) {
  return (
    <section aria-labelledby="today-progress" className="space-y-4">
      <div className="space-y-1">
        <h2
          id="today-progress"
          className="text-lg font-semibold tracking-tight"
        >
          Tiến trình học của bạn
        </h2>
        <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
          Thống kê tích lũy qua các lần học. Độ chính xác chỉ tính từ các bài
          luyện đã hoàn thành.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <CatalogProgress
          title="Hệ chữ viết"
          icon={Languages}
          unit="mục"
          href="/learn/writing-systems"
          value={progress.writingSystems}
          languageEnabled={languageEnabled}
        />
        <CatalogProgress
          title="Ngữ pháp"
          icon={TextQuote}
          unit="mẫu câu"
          href="/learn/grammar"
          value={progress.grammar}
          languageEnabled={languageEnabled}
        />
        <PracticeProgress
          title="Đọc theo chủ đề"
          icon={BookOpenText}
          href="/learn/topics"
          historyHref={topicHistoryHref(
            progress.learningTopics.learningProfileId
          )}
          action="Chọn chủ đề luyện đọc"
          value={progress.learningTopics}
          languageEnabled={languageEnabled}
        />
        <PracticeProgress
          title="Luyện nghe"
          icon={Headphones}
          href="/learn/topics"
          historyHref={topicHistoryHref(
            progress.listening.learningProfileId,
            undefined,
            "listening"
          )}
          action="Chọn chủ đề luyện nghe"
          value={progress.listening}
          languageEnabled={languageEnabled}
        />
        <section
          className="flex flex-col justify-between space-y-3 rounded-lg border border-border bg-surface-subtle/50 p-4"
          aria-label={readingMessages.practice.title}
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="inline-flex items-center gap-2 text-sm font-semibold text-foreground">
                <BookText className="size-4 text-primary" aria-hidden="true" />
                <span>{readingMessages.practice.title}</span>
              </h3>
              <span className="text-xs font-semibold tabular-nums text-muted-foreground">
                {progress.reading.practicedPassageCount}/
                {progress.reading.totalPassageCount} bài
              </span>
            </div>
            <ReadingProgressSummaryView value={progress.reading} />
          </div>
          <div>
            <Link
              href={
                languageEnabled
                  ? "/learn/reading"
                  : readingHistoryHref(progress.reading.learningProfileId)
              }
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              <span>
                {languageEnabled
                  ? readingMessages.openPassage
                  : readingMessages.practice.history}
              </span>
              <ArrowRight className="size-3.5 shrink-0" aria-hidden="true" />
            </Link>
          </div>
        </section>
      </div>
    </section>
  )
}
function CatalogProgress({
  title,
  icon: Icon,
  unit,
  href,
  value,
  languageEnabled,
}: {
  title: string
  icon: typeof Languages
  unit: string
  href: string
  value: TodayCatalogProgress
  languageEnabled: boolean
}) {
  return (
    <section
      className="flex flex-col justify-between space-y-3 rounded-lg border border-border bg-surface-subtle/50 p-4"
      aria-label={title}
    >
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="inline-flex items-center gap-2 text-sm font-semibold text-foreground">
            <Icon className="size-4 text-primary" aria-hidden="true" />
            <span>{title}</span>
          </h3>
          {value.total > 0 ? (
            <span className="text-xs font-semibold tabular-nums text-muted-foreground">
              {value.completionPercentage}%
            </span>
          ) : null}
        </div>
        {value.total === 0 ? (
          <p className="text-sm leading-6 text-muted-foreground">
            Chưa có nội dung đang xuất bản.
          </p>
        ) : (
          <>
            <div
              role="progressbar"
              aria-label={`${title}: nội dung đã học qua`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={value.completionPercentage}
              className="h-1.5 overflow-hidden rounded-full bg-muted"
            >
              <div
                className="h-full rounded-full bg-primary transition-[width] duration-300 ease-out motion-reduce:transition-none"
                style={{ width: `${value.completionPercentage}%` }}
              />
            </div>
            <div className="space-y-1 text-xs leading-5 text-muted-foreground">
              <p>
                <span className="font-medium text-foreground">
                  {value.completed}/{value.total} {unit}
                </span>{" "}
                đã học qua · {value.learning} đang học · {value.notStarted} chưa
                học
              </p>
              {value.lastStudiedAt ? (
                <p>
                  Lần học gần nhất: <TopicTime value={value.lastStudiedAt} />
                </p>
              ) : null}
            </div>
          </>
        )}
      </div>
      {languageEnabled && value.total > 0 ? (
        <div>
          <Link
            href={href}
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            <span>Tiếp tục học {title.toLowerCase()}</span>
            <ArrowRight className="size-3.5 shrink-0" aria-hidden="true" />
          </Link>
        </div>
      ) : null}
    </section>
  )
}
function PracticeProgress({
  title,
  icon: Icon,
  href,
  action,
  value,
  languageEnabled,
  historyHref,
}: {
  title: string
  icon: typeof BookOpenText
  href: string
  action: string
  value: TodayPracticeProgress
  languageEnabled: boolean
  historyHref: string
}) {
  const ratio =
    value.totalTopicCount > 0
      ? Math.round((value.practicedTopicCount / value.totalTopicCount) * 100)
      : 0

  return (
    <section
      className="flex flex-col justify-between space-y-3 rounded-lg border border-border bg-surface-subtle/50 p-4"
      aria-label={title}
    >
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="inline-flex items-center gap-2 text-sm font-semibold text-foreground">
            <Icon className="size-4 text-primary" aria-hidden="true" />
            <span>{title}</span>
          </h3>
          <span className="text-xs font-semibold tabular-nums text-muted-foreground">
            {value.practicedTopicCount}/{value.totalTopicCount} chủ đề
          </span>
        </div>
        <div
          role="progressbar"
          aria-label={`${title}: chủ đề đã luyện`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={ratio}
          className="h-1.5 overflow-hidden rounded-full bg-muted"
        >
          <div
            className="h-full rounded-full bg-primary transition-[width] duration-300 ease-out motion-reduce:transition-none"
            style={{ width: `${ratio}%` }}
          />
        </div>
        <TopicStatistics value={value} />
        {value.completedSessionCount === 0 ? (
          <p className="text-xs leading-5 text-muted-foreground">
            Chưa có bài luyện đã hoàn thành.
          </p>
        ) : null}
      </div>
      <div>
        {languageEnabled ? (
          <Link
            href={href}
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            <span>{action}</span>
            <ArrowRight className="size-3.5 shrink-0" aria-hidden="true" />
          </Link>
        ) : (
          <Link
            href={historyHref}
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            <History
              className="size-3.5 shrink-0 text-muted-foreground"
              aria-hidden="true"
            />
            <span>Xem lịch sử</span>
          </Link>
        )}
      </div>
    </section>
  )
}
