import { CurriculumBrowser } from "@/features/curriculum/components/curriculum-browser"
import { curriculumMessages } from "@/features/curriculum/messages"

export const metadata = { title: curriculumMessages.units }
export default async function Page({
  params,
}: {
  params: Promise<{ courseCode: string; unitCode: string }>
}) {
  return <CurriculumBrowser {...await params} />
}
