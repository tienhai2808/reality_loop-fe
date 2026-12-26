"use client"

import Link from "next/link"
import { useCallback, useState, type ReactNode } from "react"
import { ArrowRight, ChevronDown } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { cn } from "@/lib/utils"
import { Button, buttonVariants } from "@/components/ui/button"
import { PageHeader } from "@/components/shared/page-header"
import { useAuth } from "@/features/auth/hooks/use-auth"
import { useCurrentLearningProfile } from "@/features/learning-profile/hooks/use-current-learning-profile"
import { languageLabel } from "@/features/learning-profile/lib/language-options"
import {
  useCatalogPage,
  useCatalogResource,
} from "@/features/language-foundations/hooks/use-catalog"
import {
  CatalogFeedback,
  CatalogLoading,
  ContentUnavailable,
} from "@/features/language-foundations/components/catalog-feedback"
import type { FoundationsError } from "@/features/language-foundations/api/language-foundations-errors"
import {
  listCourses,
  getCourse,
  listUnits,
  getUnit,
  listLessons,
  getLesson,
  listActivities,
} from "../api/curriculum-api"
import type { CurriculumNode, CurriculumPath } from "../api/curriculum-schemas"
import {
  coursesHref,
  courseHref,
  unitHref,
  lessonHref,
} from "../model/curriculum-navigation"
import { curriculumMessages as messages } from "../messages"
import { LessonActivityRow } from "./lesson-activity-row"

type Route = { courseCode?: string; unitCode?: string; lessonCode?: string }
type LearningContext = {
  profileId: string
  languageCode: string
  locale: string
}
export function CurriculumBrowser(route: Route) {
  const { state: auth } = useAuth()
  const { state } = useCurrentLearningProfile()
  const profile = state.current?.profile
  if (auth.status !== "authenticated" || !profile) return null
  const context = {
    profileId: profile.id,
    languageCode: profile.targetLanguage,
    locale: profile.explanationLanguage,
  }
  const key = `${auth.user.id}:${auth.sessionId}:${profile.id}:${profile.version}:${profile.targetLanguage}:${profile.explanationLanguage}:${JSON.stringify(route)}`
  return (
    <div key={key} className="mx-auto max-w-4xl space-y-5">
      {route.courseCode && route.unitCode && route.lessonCode ? (
        <LessonPage
          context={context}
          path={{
            languageCode: context.languageCode,
            courseCode: route.courseCode,
            unitCode: route.unitCode,
            lessonCode: route.lessonCode,
          }}
        />
      ) : route.courseCode && route.unitCode ? (
        <UnitPage
          context={context}
          courseCode={route.courseCode}
          unitCode={route.unitCode}
        />
      ) : route.courseCode ? (
        <CoursePage context={context} courseCode={route.courseCode} />
      ) : (
        <CourseCatalog context={context} />
      )}
    </div>
  )
}
function CourseCatalog({ context }: { context: LearningContext }) {
  const { languageCode, locale } = context
  const loader = useCallback(
    (after: string | null, signal: AbortSignal) =>
      listCourses(languageCode, locale, after, signal),
    [languageCode, locale]
  )
  const page = useCatalogPage(
    `curriculum:${languageCode}:${locale}:courses:20`,
    loader
  )
  return (
    <>
      <PageHeader>
        <PageHeader.Title>{messages.courses}</PageHeader.Title>
        <PageHeader.Description>
          {languageLabel(languageCode)} · {messages.description}
        </PageHeader.Description>
      </PageHeader>
      <Collection page={page} empty={messages.emptyCourses}>
        {page.data?.items.map((course) => (
          <NodeLink
            key={course.id}
            node={course}
            language={languageCode}
            href={courseHref(course.code)}
            count={messages.unitsCount(course.unitCount)}
          />
        ))}
      </Collection>
    </>
  )
}
function CoursePage({
  context,
  courseCode,
}: {
  context: LearningContext
  courseCode: string
}) {
  const { languageCode, locale } = context
  const loadDetail = useCallback(
    (signal: AbortSignal) =>
      getCourse(languageCode, courseCode, locale, signal),
    [languageCode, courseCode, locale]
  )
  const loadUnits = useCallback(
    (after: string | null, signal: AbortSignal) =>
      listUnits(languageCode, courseCode, locale, after, signal),
    [languageCode, courseCode, locale]
  )
  const detail = useCatalogResource(
    `curriculum:${languageCode}:${locale}:${courseCode}:detail`,
    loadDetail
  )
  const page = useCatalogPage(
    `curriculum:${languageCode}:${locale}:${courseCode}:units:20`,
    loadUnits
  )
  return (
    <>
      <CurriculumBreadcrumbs
        courseCode={courseCode}
        current={detail.data?.course.title}
      />
      <DetailFeedback
        status={detail.status}
        error={detail.error}
        reload={detail.reload}
      />
      {detail.data ? (
        <NodeHeader
          node={detail.data.course}
          language={languageCode}
          count={messages.unitsCount(detail.data.course.unitCount)}
          description={detail.data.description}
          nativeDescription={detail.data.nativeDescription}
        />
      ) : null}
      {detail.error?.status !== 404 ? (
        <Collection
          page={page}
          empty={messages.emptyUnits}
          label={messages.units}
        >
          {page.data?.items.map((unit) => (
            <NodeLink
              key={unit.id}
              node={unit}
              language={languageCode}
              href={unitHref(courseCode, unit.code)}
              count={messages.lessonsCount(unit.lessonCount)}
            />
          ))}
        </Collection>
      ) : null}
    </>
  )
}
function UnitPage({
  context,
  courseCode,
  unitCode,
}: {
  context: LearningContext
  courseCode: string
  unitCode: string
}) {
  const { languageCode, locale } = context
  const loadDetail = useCallback(
    (signal: AbortSignal) =>
      getUnit(languageCode, courseCode, unitCode, locale, signal),
    [languageCode, courseCode, unitCode, locale]
  )
  const loadLessons = useCallback(
    (after: string | null, signal: AbortSignal) =>
      listLessons(languageCode, courseCode, unitCode, locale, after, signal),
    [languageCode, courseCode, unitCode, locale]
  )
  const detail = useCatalogResource(
    `curriculum:${languageCode}:${locale}:${courseCode}:${unitCode}:detail`,
    loadDetail
  )
  const page = useCatalogPage(
    `curriculum:${languageCode}:${locale}:${courseCode}:${unitCode}:lessons:20`,
    loadLessons
  )
  return (
    <>
      <CurriculumBreadcrumbs
        courseCode={courseCode}
        unitCode={unitCode}
        current={detail.data?.unit.title}
      />
      <DetailFeedback
        status={detail.status}
        error={detail.error}
        reload={detail.reload}
      />
      {detail.data ? (
        <NodeHeader
          node={detail.data.unit}
          language={languageCode}
          count={messages.lessonsCount(detail.data.unit.lessonCount)}
          description={detail.data.description}
          nativeDescription={detail.data.nativeDescription}
        />
      ) : null}
      {detail.error?.status !== 404 ? (
        <Collection
          page={page}
          empty={messages.emptyLessons}
          label={messages.lessons}
        >
          {page.data?.items.map((lesson) => (
            <NodeLink
              key={lesson.id}
              node={lesson}
              language={languageCode}
              href={lessonHref(courseCode, unitCode, lesson.code)}
              count={messages.activitiesCount(lesson.activityCount)}
            />
          ))}
        </Collection>
      ) : null}
    </>
  )
}
function LessonPage({
  context,
  path,
}: {
  context: LearningContext
  path: CurriculumPath
}) {
  const { locale } = context
  const { languageCode, courseCode, unitCode, lessonCode } = path
  const loadDetail = useCallback(
    (signal: AbortSignal) =>
      getLesson(
        { languageCode, courseCode, unitCode, lessonCode },
        locale,
        signal
      ),
    [languageCode, courseCode, unitCode, lessonCode, locale]
  )
  const loadActivities = useCallback(
    (after: string | null, signal: AbortSignal) =>
      listActivities(
        { languageCode, courseCode, unitCode, lessonCode },
        locale,
        after,
        signal
      ),
    [languageCode, courseCode, unitCode, lessonCode, locale]
  )
  const detail = useCatalogResource(
    `curriculum:${languageCode}:${locale}:${courseCode}:${unitCode}:${lessonCode}:detail`,
    loadDetail
  )
  const page = useCatalogPage(
    `curriculum:${languageCode}:${locale}:${courseCode}:${unitCode}:${lessonCode}:activities:20`,
    loadActivities
  )
  const currentLesson = detail.data?.lesson
  return (
    <>
      <CurriculumBreadcrumbs
        courseCode={courseCode}
        unitCode={unitCode}
        lessonCode={lessonCode}
        current={detail.data?.lesson.title}
      />
      <DetailFeedback
        status={detail.status}
        error={detail.error}
        reload={detail.reload}
      />
      {detail.data ? (
        <NodeHeader
          node={detail.data.lesson}
          language={languageCode}
          count={messages.activitiesCount(detail.data.lesson.activityCount)}
          description={detail.data.objective}
          nativeDescription={detail.data.nativeObjective}
          objective
        />
      ) : null}
      {detail.error?.status !== 404 ? (
        <Collection
          page={page}
          empty={messages.emptyActivities}
          label={messages.activities}
        >
          {currentLesson
            ? page.data?.items.map((activity) => (
                <LessonActivityRow
                  key={activity.id}
                  initial={activity}
                  locale={locale}
                  context={{
                    ...path,
                    profileId: context.profileId,
                    lessonId: currentLesson.id,
                    activityId: activity.id,
                    activityCode: activity.code,
                  }}
                />
              ))
            : null}
        </Collection>
      ) : null}
    </>
  )
}
function CurriculumBreadcrumbs({
  courseCode,
  unitCode,
  lessonCode,
  current,
}: Route & { current?: string }) {
  const crumbs = [{ href: coursesHref, label: messages.courses }]
  if (courseCode && unitCode)
    crumbs.push({ href: courseHref(courseCode), label: messages.course })
  if (courseCode && unitCode && lessonCode)
    crumbs.push({ href: unitHref(courseCode, unitCode), label: messages.unit })
  return (
    <nav aria-label={messages.breadcrumbs}>
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
        {crumbs.map((crumb) => (
          <li
            key={crumb.href}
            className="inline-flex min-w-0 items-center gap-2"
          >
            <Link
              className="inline-flex min-h-11 items-center rounded-sm break-words hover:text-primary focus-visible:outline-2 focus-visible:outline-ring"
              href={crumb.href}
            >
              {crumb.label}
            </Link>
            <span aria-hidden="true">/</span>
          </li>
        ))}
        <li aria-current="page" className="min-w-0 break-words text-foreground">
          {current ?? lessonCode ?? unitCode ?? courseCode}
        </li>
      </ol>
    </nav>
  )
}
function NodeTitle({
  node,
  language,
}: {
  node: CurriculumNode
  language: string
}) {
  const titleLocale = node.translationLocale ?? language
  return (
    <div className="space-y-1 [overflow-wrap:anywhere]">
      <span
        lang={titleLocale}
        className={cn(
          "font-semibold text-foreground transition-colors group-hover:text-primary",
          titleLocale === "ja" && "font-ja"
        )}
      >
        {node.title}
      </span>
      {node.nativeTitle !== node.title ? (
        <p
          lang={language}
          className={cn(
            "text-sm font-normal text-muted-foreground",
            language === "ja" && "font-ja"
          )}
        >
          {node.nativeTitle}
        </p>
      ) : null}
    </div>
  )
}
function NodeHeader({
  node,
  language,
  count,
  description,
  nativeDescription,
  objective = false,
}: {
  node: CurriculumNode
  language: string
  count: string
  description: string
  nativeDescription: string
  objective?: boolean
}) {
  const [nativeOpen, setNativeOpen] = useState(false)
  const titleLocale = node.translationLocale ?? language
  const titleIsJa = titleLocale === "ja"
  const nativeIsJa = language === "ja"
  return (
    <header className="space-y-4">
      <h1
        className={cn(
          "text-2xl font-semibold tracking-tight",
          titleIsJa && "font-ja"
        )}
        lang={titleLocale}
      >
        {node.title}
      </h1>
      {node.title !== node.nativeTitle ? (
        <p
          lang={language}
          className={cn(
            "text-base text-muted-foreground",
            nativeIsJa && "font-ja"
          )}
        >
          {node.nativeTitle}
        </p>
      ) : null}
      <p className="text-sm text-muted-foreground">{count}</p>
      {objective ? (
        <h2 className="text-sm font-medium">{messages.objective}</h2>
      ) : null}
      <p
        lang={titleLocale}
        className={cn(
          "whitespace-pre-wrap text-base leading-8 [overflow-wrap:anywhere]",
          titleIsJa && "font-ja"
        )}
      >
        {description}
      </p>
      {node.isTranslationFallback ? (
        <p className="text-xs text-muted-foreground">
          {messages.fallback(node.translationLocale)}
        </p>
      ) : null}
      {nativeDescription !== description ? (
        <div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-expanded={nativeOpen}
            onClick={() => setNativeOpen((value) => !value)}
            className="h-8 gap-1.5 px-2 text-xs text-muted-foreground hover:text-foreground"
          >
            <ChevronDown
              className={cn(
                "size-3.5 transition-transform duration-200",
                nativeOpen && "rotate-180"
              )}
              aria-hidden="true"
            />
            <span>{messages.nativeContent}</span>
          </Button>
          <AnimatePresence initial={false}>
            {nativeOpen ? (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.16, ease: "easeOut" }}
                className="overflow-hidden"
              >
                <p
                  lang={language}
                  className={cn(
                    "whitespace-pre-wrap pt-2 text-sm leading-8 text-muted-foreground [overflow-wrap:anywhere]",
                    nativeIsJa && "font-ja"
                  )}
                >
                  {nativeDescription}
                </p>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>
      ) : null}
    </header>
  )
}
function NodeLink({
  node,
  language,
  href,
  count,
}: {
  node: CurriculumNode
  language: string
  href: string
  count: string
}) {
  return (
    <li>
      <Link
        href={href}
        className="group flex min-h-16 items-center justify-between gap-4 rounded-md px-3 py-4 transition-colors hover:bg-muted/70 focus-visible:outline-2 focus-visible:outline-ring"
      >
        <div className="min-w-0 space-y-2">
          <NodeTitle node={node} language={language} />
          <p className="text-sm text-muted-foreground">{count}</p>
          {node.isTranslationFallback ? (
            <p className="text-xs text-muted-foreground">
              {messages.fallback(node.translationLocale)}
            </p>
          ) : null}
        </div>
        <ArrowRight
          aria-hidden="true"
          className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
        />
        <span className="sr-only">{messages.open}</span>
      </Link>
    </li>
  )
}
function DetailFeedback({
  status,
  error,
  reload,
}: {
  status: string
  error: FoundationsError | null
  reload: () => Promise<void>
}) {
  return (
    <>
      {status === "loading" ? (
        <CatalogLoading label={messages.loading} />
      ) : null}
      {error?.status === 404 ? (
        <ContentUnavailable title={messages.missing}>
          <Link
            href={coursesHref}
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            {messages.courses}
          </Link>
        </ContentUnavailable>
      ) : (
        <CatalogFeedback error={error} onRetry={() => void reload()} />
      )}
    </>
  )
}
function Collection({
  page,
  empty,
  label,
  children,
}: {
  page: {
    status: string
    data: { items: { id: string }[]; nextCursor: string | null } | null
    error: FoundationsError | null
    loadingMore: boolean
    reload: () => Promise<void>
    loadMore: () => Promise<void>
  }
  empty: string
  label?: string
  children: ReactNode
}) {
  return (
    <section className="space-y-4">
      {label ? <h2 className="text-lg font-semibold">{label}</h2> : null}
      {page.status === "loading" ? (
        <CatalogLoading label={messages.loading} />
      ) : null}
      {page.error?.status === 404 ? (
        <ContentUnavailable title={messages.missing}>
          <Link
            href="/learn"
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            {messages.explore}
          </Link>
        </ContentUnavailable>
      ) : (
        <CatalogFeedback
          error={page.error}
          onRetry={() =>
            void (page.data?.nextCursor && page.error?.status !== 400
              ? page.loadMore()
              : page.reload())
          }
        />
      )}
      {page.status === "ready" && page.data?.items.length === 0 ? (
        <ContentUnavailable title={empty}>
          <Link
            href="/learn"
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            {messages.explore}
          </Link>
        </ContentUnavailable>
      ) : null}
      {!!page.data?.items.length && page.error?.status !== 404 ? (
        <ol className="divide-y divide-border border-y border-border">
          {children}
        </ol>
      ) : null}
      {page.data?.nextCursor && !page.error ? (
        <Button
          variant="outline"
          disabled={page.loadingMore}
          aria-busy={page.loadingMore}
          onClick={() => void page.loadMore()}
        >
          {page.loadingMore ? messages.loadingMore : messages.loadMore}
        </Button>
      ) : null}
    </section>
  )
}
