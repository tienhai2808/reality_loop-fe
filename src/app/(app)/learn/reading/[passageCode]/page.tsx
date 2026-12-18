import { ReadingWorkspace } from "@/features/reading/components/reading-workspace"
import { readingMessages } from "@/features/reading/messages"

export const metadata = { title: readingMessages.navigation }
export default async function ReadingPassagePage({
  params,
}: {
  params: Promise<{ passageCode: string }>
}) {
  const { passageCode } = await params
  return <ReadingWorkspace code={passageCode} />
}
