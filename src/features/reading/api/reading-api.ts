import { z } from "zod"
import {
  requestFoundationContent,
  catalogPageQuery,
} from "@/features/language-foundations/api/language-foundations-api"
import { readingMessages as messages } from "../messages"
import { ReadingError, normalizeReadingError } from "./reading-errors"
import {
  readingPassagePageSchema,
  readingPassageDetailSchema,
  readingQuestionPageSchema,
  readingCheckRequestSchema,
  readingResultSchema,
  type ReadingPassageDetail,
  type ReadingQuestionPage,
  type ReadingCheckRequest,
} from "./reading-schemas"

const base = (language: string) =>
  `/${encodeURIComponent(language)}/reading-passages`
const passagePath = (language: string, code: string) =>
  `${base(language)}/${encodeURIComponent(code)}`
async function request<T>(
  path: string,
  query: URLSearchParams,
  schema: z.ZodType<T>,
  signal: AbortSignal,
  body?: object
) {
  try {
    return await requestFoundationContent(path, query, schema, signal, body)
  } catch (value) {
    throw normalizeReadingError(value)
  }
}
export function listReadingPassages(
  language: string,
  locale: string,
  after: string | null,
  signal: AbortSignal
) {
  return request(
    base(language),
    catalogPageQuery(20, after, locale),
    readingPassagePageSchema.refine((page) =>
      page.items.every((item) => item.languageCode === language)
    ),
    signal
  )
}
export function getReadingPassage(
  language: string,
  code: string,
  locale: string,
  signal: AbortSignal
) {
  return request(
    passagePath(language, code),
    new URLSearchParams({ locale }),
    readingPassageDetailSchema.refine(
      (value) =>
        value.passage.languageCode === language && value.passage.code === code
    ),
    signal
  )
}
export async function getReadingQuestions(
  language: string,
  detail: ReadingPassageDetail,
  locale: string,
  after: string | null,
  signal: AbortSignal
) {
  const query = catalogPageQuery(20, after, locale)
  query.set("passageVersion", String(detail.passage.version))
  const page = await request(
    `${passagePath(language, detail.passage.code)}/questions`,
    query,
    readingQuestionPageSchema,
    signal
  )
  if (
    page.passageId !== detail.passage.id ||
    page.passageVersion !== detail.passage.version
  )
    throw new ReadingError(messages.errors.conflict, 409)
  return page
}
export function readingRequestBytes(payload: ReadingCheckRequest): number {
  return new TextEncoder().encode(JSON.stringify(payload)).byteLength
}
export function checkReadingAnswers(
  language: string,
  code: string,
  page: ReadingQuestionPage,
  payload: ReadingCheckRequest,
  signal: AbortSignal
) {
  const body = readingCheckRequestSchema.parse(payload)
  if (readingRequestBytes(body) > 32 * 1024)
    throw new ReadingError(messages.errors.oversized, 413)
  if (
    body.passageVersion !== page.passageVersion ||
    body.locale !== page.requestedLocale ||
    body.answers.some((answer) => {
      const question = page.items.find((item) => item.id === answer.questionId)
      return (
        !question ||
        answer.selectedOptionIndex >= question.options.length ||
        answer.version !== question.version ||
        answer.translationLocale !== question.translationLocale ||
        answer.translationVersion !== question.translationVersion
      )
    })
  )
    throw new ReadingError(messages.errors.invalid, 400)
  return request(
    `${passagePath(language, code)}/practice/check`,
    new URLSearchParams(),
    readingResultSchema.refine((result) => {
      if (
        result.passageId !== page.passageId ||
        result.passageVersion !== body.passageVersion ||
        result.requestedLocale !== page.requestedLocale ||
        result.questionCount !== body.answers.length ||
        result.items.length !== body.answers.length ||
        new Set(result.items.map((item) => item.questionId)).size !==
          body.answers.length
      )
        return false
      return result.items.every((item) => {
        const answer = body.answers.find(
          (value) => value.questionId === item.questionId
        )
        const question = page.items.find(
          (value) => value.id === item.questionId
        )
        return (
          answer &&
          question &&
          item.selectedOptionIndex === answer.selectedOptionIndex &&
          item.correctOptionIndex < question.options.length &&
          item.version === answer.version &&
          item.translationVersion === answer.translationVersion &&
          item.translationLocale === answer.translationLocale
        )
      })
    }),
    signal,
    body
  )
}
