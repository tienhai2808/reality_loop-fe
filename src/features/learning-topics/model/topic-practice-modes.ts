import type { CatalogPage } from "@/features/language-foundations/api/language-foundations-schemas"
import type { PracticeSessionApi } from "@/features/practice/hooks/use-practice-session-engine"
import * as reading from "../api/learning-topic-practice-api"
import * as listening from "@/features/listening-practice/api/listening-practice-api"
import type {
  LearningTopicPracticeDetail,
  LearningTopicPracticeOptions,
  LearningTopicPracticeStatus,
  LearningTopicProgress,
  LearningTopicProgressSummary,
  StartLearningTopicPracticeRequest,
} from "../api/learning-topic-practice-schemas"
import type {
  ListeningPracticeDetail,
  ListeningPracticeOptions,
  ListeningTopicProgress,
} from "@/features/listening-practice/api/listening-practice-schemas"

export type TopicPracticeMode = "reading" | "listening"
export type TopicPracticeDetail =
  LearningTopicPracticeDetail | ListeningPracticeDetail
export type TopicPracticeOptions =
  LearningTopicPracticeOptions | ListeningPracticeOptions
export type TopicPracticeProgress =
  LearningTopicProgress | ListeningTopicProgress

// Two explicit topic practice modes share lifecycle/UI; their contracts and data stay separate.
type TopicPracticeModeConfig = {
  title: string
  shortLabel: string
  historyPath: string
  setupSegment: string
  sessionBase: string
  getOptions: (
    profileId: string,
    signal: AbortSignal
  ) => Promise<TopicPracticeOptions>
  start: (
    profileId: string,
    payload: StartLearningTopicPracticeRequest,
    signal: AbortSignal
  ) => Promise<TopicPracticeDetail>
  list: typeof reading.listTopicPractice
  sessionApi: PracticeSessionApi<TopicPracticeDetail>
  summary: (
    profileId: string,
    signal: AbortSignal
  ) => Promise<LearningTopicProgressSummary>
  progress: (
    profileId: string,
    after: string | null,
    signal: AbortSignal
  ) => Promise<CatalogPage<TopicPracticeProgress>>
  progressDetail: (
    profileId: string,
    topicId: string,
    signal: AbortSignal
  ) => Promise<TopicPracticeProgress>
}
export const topicPracticeModes: Record<
  TopicPracticeMode,
  TopicPracticeModeConfig
> = {
  reading: {
    title: "Luyện đọc theo chủ đề",
    shortLabel: "Luyện đọc",
    historyPath: "/learn/topics/history",
    setupSegment: "practice",
    sessionBase: "/learn/topics/practice",
    getOptions: reading.getTopicPracticeOptions,
    start: reading.startTopicPractice,
    list: reading.listTopicPractice,
    sessionApi: {
      get: reading.getTopicPractice,
      answer: reading.answerTopicPractice,
      abandon: reading.abandonTopicPractice,
    },
    summary: reading.getTopicProgressSummary,
    progress: reading.listTopicProgress,
    progressDetail: reading.getTopicProgress,
  },
  listening: {
    title: "Luyện nghe theo chủ đề",
    shortLabel: "Luyện nghe",
    historyPath: "/learn/topics/listening/history",
    setupSegment: "listening",
    sessionBase: "/learn/topics/listening/sessions",
    getOptions: listening.getListeningPracticeOptions,
    start: listening.startListeningPractice,
    list: listening.listListeningPractice,
    sessionApi: {
      get: listening.getListeningPractice,
      answer: listening.answerListeningPractice,
      abandon: listening.abandonListeningPractice,
    },
    summary: listening.getListeningProgressSummary,
    progress: listening.listListeningProgress,
    progressDetail: listening.getListeningProgress,
  },
}
export function topicSetupHref(
  topicCode: string,
  mode: TopicPracticeMode = "reading"
) {
  return `/learn/topics/${encodeURIComponent(topicCode)}/${topicPracticeModes[mode].setupSegment}`
}
export type TopicPracticeStatus = LearningTopicPracticeStatus
