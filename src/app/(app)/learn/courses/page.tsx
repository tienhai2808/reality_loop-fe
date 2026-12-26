import { CurriculumBrowser } from "@/features/curriculum/components/curriculum-browser"
import { curriculumMessages } from "@/features/curriculum/messages"

export const metadata = { title: curriculumMessages.courses }
export default function Page() {
  return <CurriculumBrowser />
}
