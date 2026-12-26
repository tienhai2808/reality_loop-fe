import {
  readingSessionHref,
  readingHistoryHref,
} from "@/features/reading/model/reading-practice-context"
import { readingMessages } from "@/features/reading/messages"
import {
  practiceSessionHref,
  practiceHistoryHref,
} from "@/features/writing-system-practice/model/practice-handoff"
import { grammarSessionHref } from "@/features/grammar-practice/model/grammar-practice-handoff"
import { grammarHistoryHref } from "@/features/grammar-practice/model/grammar-history-url"
import {
  topicSessionHref,
  topicHistoryHref,
} from "@/features/learning-topics/model/topic-practice-context"
import type { TodayContinueCard, TodayPracticeKind } from "../api/today-schemas"

export const todayPracticeLabels: Record<TodayPracticeKind, string> = {
  WritingSystem: "Luyện nhận diện chữ",
  Grammar: "Luyện ngữ pháp",
  LearningTopic: "Luyện đọc theo chủ đề",
  Listening: "Luyện nghe",
  Reading: readingMessages.practice.title,
}
export function todaySessionHref(
  profileId: string,
  card: TodayContinueCard
): string {
  switch (card.kind) {
    case "WritingSystem":
      return latest(practiceSessionHref(profileId, card.id))
    case "Grammar":
      return latest(grammarSessionHref(profileId, card.id))
    case "LearningTopic":
      return latest(topicSessionHref(profileId, card.id))
    case "Reading":
      return latest(readingSessionHref(profileId, card.id))
    case "Listening":
      return latest(topicSessionHref(profileId, card.id, "listening"))
  }
}
// Frontend-only resume marker bypasses creation handoff snapshots on entry.
function latest(path: string) {
  return `${path}?${new URLSearchParams({ resume: "1" })}`
}
export function todayHistoryHref(
  profileId: string,
  kind: TodayPracticeKind
): string {
  let base: string
  switch (kind) {
    case "WritingSystem":
      base = practiceHistoryHref()
      break
    case "Grammar":
      base = grammarHistoryHref(profileId)
      break
    case "LearningTopic":
      base = topicHistoryHref(profileId)
      break
    case "Reading":
      base = readingHistoryHref(profileId)
      break
    case "Listening":
      base = topicHistoryHref(profileId, undefined, "listening")
      break
  }
  const [path, search = ""] = base.split("?")
  const query = new URLSearchParams(search)
  query.set("profile", profileId)
  query.set("status", "InProgress")
  return `${path}?${query}`
}
