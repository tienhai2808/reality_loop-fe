import { ReadingPracticeHistory } from "@/features/reading/components/reading-practice-history"
import { readingMessages } from "@/features/reading/messages"
export const metadata = { title: readingMessages.practice.history }
export default function Page() {
  return <ReadingPracticeHistory />
}
