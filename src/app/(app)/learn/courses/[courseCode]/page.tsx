import { CurriculumBrowser } from "@/features/curriculum/components/curriculum-browser"
import { curriculumMessages } from "@/features/curriculum/messages"

export const metadata = { title: curriculumMessages.courses }
export default async function Page({
  params,
}: {
  params: Promise<{ courseCode: string }>
}) {
  return <CurriculumBrowser {...await params} />
}
