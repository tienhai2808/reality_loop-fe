import Link from "next/link"
import { ArrowRight, BookOpenText, Play } from "lucide-react"
import { buttonVariants } from "@/components/ui/button"
import { TopicTime } from "@/features/learning-topics/components/topic-progress"
import type { TodayVocabularyReview } from "../api/today-schemas"

export function TodayVocabularyReviewSection({
  review,
  languageEnabled,
}: {
  review: TodayVocabularyReview
  languageEnabled: boolean
}) {
  return (
    <section
      aria-labelledby="today-review"
      className="space-y-4 rounded-lg border border-border bg-surface p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2
          id="today-review"
          className="inline-flex items-center gap-2 text-base font-semibold"
        >
          <BookOpenText className="size-4 text-primary" aria-hidden="true" />
          <span>Ôn từ vựng</span>
        </h2>
        {review.due > 0 ? (
          <span className="inline-flex items-center rounded-full border border-primary/20 bg-primary/10 px-2.5 py-0.5 text-xs font-semibold tabular-nums text-primary">
            {review.due} thẻ đến hạn
          </span>
        ) : null}
      </div>
      {review.due > 0 ? (
        <>
          <div className="space-y-1">
            <p className="text-xl font-semibold tracking-tight">
              {review.due} thẻ đang chờ ôn
            </p>
            <p className="text-sm text-muted-foreground">
              Mở hàng đợi để ôn các thẻ hiện có.
            </p>
          </div>
          <div>
            <Link
              className={buttonVariants({ size: "lg" })}
              href="/learn/vocabulary?mode=review"
            >
              <Play className="size-4 shrink-0" aria-hidden="true" />
              <span>Bắt đầu ôn</span>
            </Link>
          </div>
        </>
      ) : review.total === 0 ? (
        <>
          <div className="space-y-1">
            <p className="font-medium">Bắt đầu xây dựng vốn từ của bạn.</p>
            <p className="max-w-xl text-sm leading-6 text-muted-foreground">
              Thêm nghĩa từ khu Từ vựng để có thẻ ôn về sau.
            </p>
          </div>
          {languageEnabled ? (
            <div>
              <Link
                className={buttonVariants({ variant: "outline", size: "sm" })}
                href="/learn/vocabulary"
              >
                <span>Khám phá từ vựng</span>
                <ArrowRight className="size-3.5 shrink-0" aria-hidden="true" />
              </Link>
            </div>
          ) : null}
        </>
      ) : (
        <>
          <div className="space-y-1">
            <p className="font-medium">Hiện không có thẻ cần ôn.</p>
            {review.nextFutureReviewAt ? (
              <p className="text-sm text-muted-foreground">
                Lượt ôn tiếp theo:{" "}
                <TopicTime value={review.nextFutureReviewAt} />
              </p>
            ) : null}
          </div>
          {languageEnabled ? (
            <div>
              <Link
                className={buttonVariants({ variant: "outline", size: "sm" })}
                href="/learn/vocabulary"
              >
                <span>Xem từ vựng</span>
                <ArrowRight className="size-3.5 shrink-0" aria-hidden="true" />
              </Link>
            </div>
          ) : null}
        </>
      )}
      {review.total > 0 ? (
        <p className="border-t border-border/70 pt-3 text-xs leading-6 text-muted-foreground">
          {review.total} thẻ đã lưu · {review.new} mới · {review.learning} đang
          học · {review.reviewing} đang ôn
        </p>
      ) : null}
    </section>
  )
}
