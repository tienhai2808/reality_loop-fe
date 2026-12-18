"use client"

import Link from "next/link"
import { useEffect, useRef } from "react"
import { usePathname } from "next/navigation"
import { ArrowRight, RefreshCw, SlidersHorizontal } from "lucide-react"
import { Button, buttonVariants } from "@/components/ui/button"
import { PageHeader } from "@/components/shared/page-header"
import { useAuth } from "@/features/auth/hooks/use-auth"
import { useCurrentLearningProfile } from "@/features/learning-profile/hooks/use-current-learning-profile"
import {
  languageLabel,
  proficiencyLabels,
  learningGoalLabels,
} from "@/features/learning-profile/lib/language-options"
import {
  CatalogFeedback,
  CatalogLoading,
} from "@/features/language-foundations/components/catalog-feedback"
import { TopicTime } from "@/features/learning-topics/components/topic-progress"
import { useToday } from "../hooks/use-today"
import { TodayVocabularyReviewSection } from "./today-vocabulary-review"
import { TodayContinueLearning } from "./today-continue-learning"
import { TodayProgressOverview } from "./today-progress-overview"

export function TodayOverview() {
  const { state: auth } = useAuth()
  const { state } = useCurrentLearningProfile()
  const pathname = usePathname()
  const profile = state.current?.profile
  // Inactive preserved routes have no resource or focus listener mounted.
  if (pathname !== "/" || auth.status !== "authenticated" || !profile)
    return null
  const owner = `${auth.user.id}:${auth.sessionId}`
  return (
    <TodayContent
      key={`${owner}:${profile.id}:${profile.version}`}
      owner={owner}
      profileId={profile.id}
      profileVersion={profile.version}
    />
  )
}
function TodayContent({
  owner,
  profileId,
  profileVersion,
}: {
  owner: string
  profileId: string
  profileVersion: number
}) {
  const overview = useToday(owner, profileId, profileVersion, 5)
  const { refreshCurrent } = useCurrentLearningProfile()
  const rechecked = useRef(false)
  useEffect(() => {
    if (overview.error?.status === 404 && !rechecked.current) {
      rechecked.current = true
      void refreshCurrent().catch(() => undefined)
    }
  }, [overview.error, refreshCurrent])
  const data = overview.data
  return (
    <div className="mx-auto max-w-4xl space-y-8 pb-4">
      <PageHeader>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <PageHeader.Title>Hôm nay</PageHeader.Title>
          <Button
            variant="ghost"
            disabled={overview.status === "loading" || !!overview.error}
            aria-busy={overview.status === "loading"}
            onClick={() => void overview.reload()}
          >
            <RefreshCw className="size-4" aria-hidden="true" />
            Tải lại tổng quan
          </Button>
        </div>
        <PageHeader.Description>
          Ôn từ đến hạn, tiếp tục bài còn dở và xem tiến trình học của bạn.
        </PageHeader.Description>
      </PageHeader>
      {overview.status === "loading" ? (
        <CatalogLoading label="Đang tải tổng quan học tập…" />
      ) : null}
      <CatalogFeedback
        error={overview.error}
        onRetry={() => void overview.reload()}
      />
      {overview.error?.status === 404 ? (
        <p className="text-sm leading-7 text-muted-foreground">
          Không tìm thấy tổng quan cho hồ sơ này.{" "}
          <Link
            className="rounded-sm text-primary underline focus-visible:outline-2 focus-visible:outline-ring"
            href="/settings/learning"
          >
            Kiểm tra hoặc chọn lại hồ sơ học
          </Link>
          .
        </p>
      ) : null}
      {data ? (
        <>
          <section
            className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-border bg-surface-subtle/50 p-4 sm:p-5"
            aria-label="Hồ sơ học hiện tại"
          >
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-muted-foreground">
                  Hồ sơ học hiện tại
                </span>
                <span className="text-xs text-muted-foreground">·</span>
                <span className="text-xs text-muted-foreground">
                  Giải thích bằng{" "}
                  {languageLabel(data.profile.explanationLanguage)}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="text-lg font-semibold tracking-tight text-foreground">
                  {languageLabel(data.profile.targetLanguage)}
                </h2>
                <span className="inline-flex items-center rounded-full border border-border bg-surface px-2.5 py-0.5 text-xs font-medium text-foreground">
                  {proficiencyLabels[data.profile.proficiencyLevel]}
                </span>
                <span className="inline-flex items-center rounded-full border border-primary/20 bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
                  {learningGoalLabels[data.profile.primaryGoal]}
                </span>
              </div>
            </div>
            <Link
              href="/settings/learning"
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              <SlidersHorizontal
                className="size-3.5 shrink-0 text-muted-foreground"
                aria-hidden="true"
              />
              <span>Đổi hồ sơ học</span>
            </Link>
          </section>
          {!data.isLanguageEnabled ? (
            <p
              role="status"
              className="rounded-r-md border-l-2 border-warning bg-warning-subtle/40 p-3.5 text-sm leading-6 text-foreground/90"
            >
              Nội dung học của ngôn ngữ này hiện chưa có. Bạn vẫn có thể tiếp
              tục các bài đã lưu và xem thống kê trước đây.
            </p>
          ) : null}
          <TodayVocabularyReviewSection
            review={data.vocabularyReview}
            languageEnabled={data.isLanguageEnabled}
          />
          <TodayContinueLearning
            profileId={data.profile.id}
            cards={data.continueLearning}
            hasMore={data.hasMoreContinueLearning}
          />
          <TodayProgressOverview
            progress={data.progress}
            languageEnabled={data.isLanguageEnabled}
          />
          <footer className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-border pt-4">
            <Link
              className={buttonVariants({ variant: "outline", size: "sm" })}
              href="/learn"
            >
              <span>Khám phá khu Học</span>
              <ArrowRight className="size-3.5 shrink-0" aria-hidden="true" />
            </Link>
            <p className="text-xs leading-6 text-muted-foreground">
              Dữ liệu tại <TopicTime value={data.asOf} />
            </p>
          </footer>
        </>
      ) : null}
    </div>
  )
}
