import { LearningTopics } from "@/features/learning-topics/components/learning-topics"
export const metadata = { title: "Luyện đọc theo chủ đề" }
export default async function Page({
  params,
}: {
  params: Promise<{ topicCode: string }>
}) {
  const { topicCode } = await params
  return <LearningTopics topicCode={topicCode} practice />
}
