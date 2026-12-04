import { z } from "zod"
import {
  catalogPageQuery,
  getFoundationContent,
  requestFoundationContent,
} from "@/features/language-foundations/api/language-foundations-api"
import {
  learningTopicSummarySchema,
  learningTopicDetailSchema,
  learningTopicItemPageSchema,
  topicPracticeRequestSchema,
  topicPracticeResponseSchema,
  topicPracticeCheckRequestSchema,
  topicPracticeCheckResponseSchema,
  type TopicPracticeCheckRequest,
} from "./learning-topics-schemas"

const base = (language: string) =>
  `/${encodeURIComponent(language)}/learning-topics`
const topicPath = (language: string, topic: string) =>
  `${base(language)}/${encodeURIComponent(topic)}`
export function listLearningTopics(
  language: string,
  locale: string,
  signal: AbortSignal
) {
  return getFoundationContent(
    base(language),
    new URLSearchParams({ locale }),
    z
      .array(learningTopicSummarySchema)
      .refine((items) => items.every((item) => item.languageCode === language)),
    signal
  )
}
export function getLearningTopic(
  language: string,
  topic: string,
  locale: string,
  signal: AbortSignal
) {
  return getFoundationContent(
    topicPath(language, topic),
    new URLSearchParams({ locale }),
    learningTopicDetailSchema.refine(
      (value) =>
        value.topic.languageCode === language && value.topic.code === topic
    ),
    signal
  )
}
export function listLearningTopicItems(
  language: string,
  topic: string,
  after: string | null,
  signal: AbortSignal
) {
  return getFoundationContent(
    `${topicPath(language, topic)}/items`,
    catalogPageQuery(100, after),
    learningTopicItemPageSchema,
    signal
  )
}
export function generateTopicPractice(
  language: string,
  topic: string,
  questionCount: number,
  signal: AbortSignal
) {
  return requestFoundationContent(
    `${topicPath(language, topic)}/practice`,
    new URLSearchParams(),
    topicPracticeResponseSchema.refine(
      (value) => value.items.length === questionCount
    ),
    signal,
    topicPracticeRequestSchema.parse({ questionCount })
  )
}
export function checkTopicPractice(
  language: string,
  topic: string,
  payload: TopicPracticeCheckRequest,
  signal: AbortSignal
) {
  const body = topicPracticeCheckRequestSchema.parse(payload)
  return requestFoundationContent(
    `${topicPath(language, topic)}/practice/check`,
    new URLSearchParams(),
    topicPracticeCheckResponseSchema.refine(
      (result) =>
        result.items.length === body.answers.length &&
        result.items.every((item) =>
          body.answers.some((answer) => answer.itemId === item.itemId)
        )
    ),
    signal,
    body
  )
}
