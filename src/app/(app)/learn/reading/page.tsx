import { ReadingCatalog } from "@/features/reading/components/reading-catalog"
import { readingMessages } from "@/features/reading/messages"

export const metadata = { title: readingMessages.navigation }
export default function ReadingPage() {
  return <ReadingCatalog />
}
