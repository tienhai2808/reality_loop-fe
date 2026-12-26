"use client"

import Link from "next/link"
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react"
import { usePathname, useSearchParams } from "next/navigation"
import { ArrowLeft } from "lucide-react"
import { buttonVariants } from "@/components/ui/button"
import { useAuth } from "@/features/auth/hooks/use-auth"
import { useCurrentLearningProfile } from "@/features/learning-profile/hooks/use-current-learning-profile"
import { useCatalogResource } from "@/features/language-foundations/hooks/use-catalog"
import {
  CatalogFeedback,
  CatalogLoading,
} from "@/features/language-foundations/components/catalog-feedback"
import { FoundationsError } from "@/features/language-foundations/api/language-foundations-errors"
import { getActivity } from "../api/curriculum-api"
import type {
  LearningActivityKind,
  LearningLessonActivity,
} from "../api/curriculum-schemas"
import { curriculumMessages as messages } from "../messages"
import {
  activityQuestionPolicy,
  activitySourceHref,
  coursesHref,
  lessonHref,
  readCurriculumContext,
  withCurriculumContext,
  type CurriculumNavigationContext,
} from "./curriculum-navigation"

type Launch = {
  context: CurriculumNavigationContext
  activity: LearningLessonActivity
  locale: string
  receivedAt: number
}
type SourceContext = {
  context: CurriculumNavigationContext
  activity: LearningLessonActivity | null
  prepare: (
    kind: LearningActivityKind,
    code: string,
    count: number | null,
    signal: AbortSignal
  ) => Promise<LearningLessonActivity>
  href: (href: string) => string
  reload: () => Promise<void>
}
const Navigation = createContext<
  ((value: Omit<Launch, "receivedAt">) => void) | null
>(null)
const Source = createContext<SourceContext | null>(null)
export const useCurriculumSource = () => useContext(Source)
export const useCurriculumLaunch = () => useContext(Navigation)

export function CurriculumNavigationProvider({
  children,
}: {
  children: ReactNode
}) {
  const { state: auth } = useAuth()
  const { state } = useCurrentLearningProfile()
  const profile = state.current?.profile
  const owner =
    auth.status === "authenticated"
      ? `${auth.user.id}:${auth.sessionId}`
      : auth.status
  return (
    <Scope
      key={`${owner}:${profile?.id}:${profile?.version}:${profile?.explanationLanguage}`}
      profileId={profile?.id}
      language={profile?.targetLanguage}
      locale={profile?.explanationLanguage}
    >
      {children}
    </Scope>
  )
}
function Scope({
  children,
  profileId,
  language,
  locale,
}: {
  children: ReactNode
  profileId?: string
  language?: string
  locale?: string
}) {
  const [launch, setLaunch] = useState<Launch | null>(null)
  const remember = useCallback(
    (value: Omit<Launch, "receivedAt">) =>
      setLaunch({ ...value, receivedAt: Date.now() }),
    []
  )
  const search = useSearchParams()
  const pathname = usePathname()
  const raw = search.get("curriculum")
  const context = useMemo(() => readCurriculumContext(raw), [raw])
  const savedSession =
    /^\/learn\/(?:practice\/[^/]+\/[^/]+|grammar\/practice\/[^/]+\/[^/]+|topics\/practice\/[^/]+\/[^/]+|topics\/listening\/sessions\/[^/]+\/[^/]+|reading\/practice\/[^/]+\/[^/]+|handwriting\/[^/]+\/attempts\/[^/]+)\/?$/.test(
      pathname
    )
  let content = children
  if (raw !== null && !context)
    content = (
      <p role="alert" className="text-sm">
        {messages.invalidContext}
      </p>
    )
  else if (context) {
    const returnLink = (
      <Link
        href={lessonHref(
          context.courseCode,
          context.unitCode,
          context.lessonCode
        )}
        className="inline-flex min-h-11 items-center gap-2 rounded-sm text-sm text-primary hover:underline focus-visible:outline-2 focus-visible:outline-ring"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        {messages.backToLesson}
      </Link>
    )
    content = (
      <div className="space-y-4">
        {returnLink}
        {context.profileId !== profileId ||
        context.languageCode !== language ||
        !locale ? (
          <div className="space-y-3">
            <p
              role="status"
              className="text-sm leading-7 text-muted-foreground"
            >
              {messages.profileChanged}
            </p>
            <Link className="text-sm text-primary underline" href={coursesHref}>
              {messages.courses}
            </Link>
          </div>
        ) : savedSession ? (
          <Source.Provider
            value={{
              context,
              activity: null,
              href: (href) => withCurriculumContext(href, context),
              reload: async () => {},
              prepare: async () => {
                throw new FoundationsError(messages.invalidContext, 400)
              },
            }}
          >
            {children}
          </Source.Provider>
        ) : (
          <BoundSource
            key={`${raw}:${pathname}`}
            context={context}
            locale={locale}
            launch={launch}
          >
            {children}
          </BoundSource>
        )}
      </div>
    )
  }
  return <Navigation.Provider value={remember}>{content}</Navigation.Provider>
}
function BoundSource({
  context,
  locale,
  launch,
  children,
}: {
  context: CurriculumNavigationContext
  locale: string
  launch: Launch | null
  children: ReactNode
}) {
  const pathname = usePathname()
  const search = useSearchParams()
  const usedHandoff = useRef(false)
  const loader = useCallback(
    (signal: AbortSignal) => {
      if (
        !usedHandoff.current &&
        launch &&
        JSON.stringify(launch.context) === JSON.stringify(context) &&
        launch.locale === locale &&
        Date.now() - launch.receivedAt < 30_000
      ) {
        usedHandoff.current = true
        return Promise.resolve(launch.activity)
      }
      usedHandoff.current = true
      return getActivity(context, context.activityCode, locale, signal)
    },
    [context, locale, launch]
  )
  const resource = useCatalogResource(
    `curriculum-source:${JSON.stringify(context)}:${locale}`,
    loader
  )
  const activity = resource.data
  const destination = activity ? activitySourceHref(activity) : null
  const [expectedPath, expectedQuery] = destination?.split("?") ?? []
  const matchesRoute =
    expectedPath === pathname &&
    [...new URLSearchParams(expectedQuery)].every(
      ([key, value]) => search.get(key) === value
    )
  const valid =
    activity?.id === context.activityId &&
    activity.learningLessonId === context.lessonId
  const independentQuery = new URLSearchParams(search)
  independentQuery.delete("curriculum")
  const independentHref = `${pathname}${independentQuery.size ? `?${independentQuery}` : ""}`
  async function prepare(
    kind: LearningActivityKind,
    code: string,
    count: number | null,
    signal: AbortSignal
  ) {
    const latest = await getActivity(
      context,
      context.activityCode,
      locale,
      signal
    )
    if (
      latest.id !== context.activityId ||
      latest.learningLessonId !== context.lessonId ||
      latest.kind !== kind ||
      latest.source?.code !== code
    )
      throw new FoundationsError(messages.invalidContext, 409)
    if (!latest.isAvailable || !activitySourceHref(latest))
      throw new FoundationsError(
        latest.unavailableReason
          ? messages[latest.unavailableReason]
          : messages.unsupported,
        409
      )
    if (count !== null) {
      const policy = activityQuestionPolicy(latest)
      if (
        !policy ||
        !Number.isInteger(count) ||
        count < policy.min ||
        count > policy.max
      )
        throw new FoundationsError(messages.invalidQuestions, 409)
    }
    return latest
  }
  return (
    <>
      {resource.status === "loading" ? (
        <CatalogLoading label={messages.loading} />
      ) : null}
      <CatalogFeedback
        error={resource.error}
        onRetry={() => void resource.reload()}
      />
      {activity ? (
        valid && matchesRoute ? (
          <Source.Provider
            value={{
              context,
              activity,
              prepare,
              reload: resource.reload,
              href: (href) => withCurriculumContext(href, context),
            }}
          >
            {children}
          </Source.Provider>
        ) : (
          <div className="space-y-3">
            <p
              role="status"
              className="text-sm leading-7 text-muted-foreground"
            >
              {!activity.isAvailable && activity.unavailableReason
                ? messages[activity.unavailableReason]
                : messages.invalidContext}
            </p>
            <Link
              className={buttonVariants({ variant: "outline", size: "sm" })}
              href={independentHref}
            >
              {messages.independent}
            </Link>
          </div>
        )
      ) : null}
    </>
  )
}
