import { TopicPracticeSession } from "@/features/learning-topics/components/topic-practice-session"
export const metadata = { title: "Bài luyện chủ đề" }
export default async function Page({
  params,
}: {
  params: Promise<{ profileId: string; sessionId: string }>
}) {
  return <TopicPracticeSession {...await params} />
}
