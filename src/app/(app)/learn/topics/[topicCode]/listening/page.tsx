import { TopicPracticeSetup } from "@/features/learning-topics/components/learning-topic-practice"
export const metadata = { title: "Luyện nghe theo chủ đề" }
export default async function Page({
  params,
}: {
  params: Promise<{ topicCode: string }>
}) {
  const { topicCode } = await params
  return <TopicPracticeSetup topicCode={topicCode} mode="listening" />
}
