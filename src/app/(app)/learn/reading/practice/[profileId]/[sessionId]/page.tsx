import { ReadingPracticeWorkspace } from "@/features/reading/components/reading-practice-workspace"
import { readingMessages } from "@/features/reading/messages"
export const metadata = { title: readingMessages.practice.title }
export default async function Page({
  params,
}: {
  params: Promise<{ profileId: string; sessionId: string }>
}) {
  return <ReadingPracticeWorkspace {...await params} />
}
