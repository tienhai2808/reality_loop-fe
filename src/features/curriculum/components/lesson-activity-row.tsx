"use client"

import { useEffect, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import {
  BookOpen,
  BookText,
  CircleHelp,
  Headphones,
  Languages,
  NotebookText,
  PenLine,
  Speech,
  TextQuote,
  type LucideIcon,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { CatalogFeedback } from "@/features/language-foundations/components/catalog-feedback"
import {
  FoundationsError,
  normalizeFoundationsError,
} from "@/features/language-foundations/api/language-foundations-errors"
import { getActivity } from "../api/curriculum-api"
import {
  activityKindSchema,
  type LearningActivityKind,
  type LearningLessonActivity,
} from "../api/curriculum-schemas"
import {
  activitySourceHref,
  withCurriculumContext,
  type CurriculumNavigationContext,
} from "../model/curriculum-navigation"
import { useCurriculumLaunch } from "../model/curriculum-source-context"
import { curriculumMessages as messages } from "../messages"

const icons: Record<LearningActivityKind, LucideIcon> = {
  WritingSystemStudy: Languages,
  WritingSystemPractice: Languages,
  HandwritingPractice: PenLine,
  PronunciationStudy: Speech,
  VocabularyStudy: BookOpen,
  GrammarStudy: TextQuote,
  GrammarPractice: TextQuote,
  LearningTopicStudy: NotebookText,
  LearningTopicPractice: NotebookText,
  ListeningPractice: Headphones,
  ReadingStudy: BookText,
  ReadingPractice: BookText,
}
export function LessonActivityRow({
  initial,
  context,
  locale,
}: {
  initial: LearningLessonActivity
  context: CurriculumNavigationContext
  locale: string
}) {
  const [refreshed, setRefreshed] = useState<{
    base: LearningLessonActivity
    activity: LearningLessonActivity
  } | null>(null)
  const activity = refreshed?.base === initial ? refreshed.activity : initial
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<FoundationsError | null>(null)
  const active = useRef<AbortController | null>(null)
  const router = useRouter()
  const remember = useCurriculumLaunch()
  useEffect(() => () => active.current?.abort(), [])
  const known = activityKindSchema.safeParse(activity.kind)
  const Icon = known.success ? icons[known.data] : CircleHelp
  const label = known.success
    ? messages.kinds[known.data]
    : messages.unsupported
  const available = !!activitySourceHref(activity)
  async function open() {
    if (active.current || (error?.retryAt && error.retryAt > Date.now())) return
    const controller = new AbortController()
    active.current = controller
    setPending(true)
    setError(null)
    try {
      const latest = await getActivity(
        context,
        context.activityCode,
        locale,
        controller.signal
      )
      if (controller.signal.aborted) return
      if (
        latest.id !== context.activityId ||
        latest.learningLessonId !== context.lessonId
      )
        throw new FoundationsError(messages.invalidContext, 409)
      setRefreshed({ base: initial, activity: latest })
      const href = activitySourceHref(latest)
      if (!href) return
      remember?.({ context, activity: latest, locale })
      router.push(withCurriculumContext(href, context))
    } catch (value) {
      if (!controller.signal.aborted) setError(normalizeFoundationsError(value))
    } finally {
      if (active.current === controller) active.current = null
      if (!controller.signal.aborted) setPending(false)
    }
  }
  return (
    <li className="space-y-3 py-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1 space-y-2">
          <p className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground">
            <Icon className="size-4 shrink-0" aria-hidden="true" />
            {label}
          </p>
          {activity.source ? (
            <>
              <h3
                lang={activity.source.translationLocale ?? context.languageCode}
                className={cn(
                  "text-base font-semibold [overflow-wrap:anywhere]",
                  (activity.source.translationLocale ??
                    context.languageCode) === "ja" && "font-ja"
                )}
              >
                {activity.source.title}
              </h3>
              {activity.source.nativeTitle !== activity.source.title ? (
                <p
                  lang={context.languageCode}
                  className={cn(
                    "text-sm text-muted-foreground [overflow-wrap:anywhere]",
                    context.languageCode === "ja" && "font-ja"
                  )}
                >
                  {activity.source.nativeTitle}
                </p>
              ) : null}
            </>
          ) : null}
          {activity.availableQuestionCount !== null ? (
            <p className="text-xs text-muted-foreground">
              {messages.questions(activity.availableQuestionCount)}
            </p>
          ) : null}
          {!available ? (
            <p
              id={`activity-${activity.id}-availability`}
              className="text-sm leading-7 text-muted-foreground"
            >
              {activity.unavailableReason
                ? messages[activity.unavailableReason]
                : messages.unsupported}
            </p>
          ) : null}
        </div>
        <Button
          variant="outline"
          className="min-h-11"
          disabled={!available || pending || !!error}
          aria-busy={pending}
          aria-label={messages.openActivity(label, activity.source?.title)}
          aria-describedby={
            !available ? `activity-${activity.id}-availability` : undefined
          }
          onClick={() => void open()}
        >
          {pending
            ? messages.opening
            : activity.minQuestionCount !== null
              ? messages.start
              : messages.open}
        </Button>
      </div>
      <CatalogFeedback error={error} onRetry={() => void open()} />
    </li>
  )
}
