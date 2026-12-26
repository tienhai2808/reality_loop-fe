"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  BookOpenText,
  Languages,
  Speech,
  TextQuote,
  NotebookText,
  BookText,
  GraduationCap,
} from "lucide-react"
import { curriculumMessages } from "@/features/curriculum/messages"
import { readingMessages } from "@/features/reading/messages"
import { languageLabel } from "@/features/learning-profile/lib/language-options"
import { useCurrentLearningProfile } from "@/features/learning-profile/hooks/use-current-learning-profile"
import { cn } from "@/lib/utils"

const sections = [
  {
    label: curriculumMessages.courses,
    href: "/learn/courses",
    aliases: [],
    icon: GraduationCap,
  },
  {
    label: "Bảng chữ",
    href: "/learn/writing-systems",
    aliases: ["/learn/handwriting", "/learn/practice"],
    icon: Languages,
  },
  { label: "Phát âm", href: "/learn/pronunciation", aliases: [], icon: Speech },
  {
    label: "Từ vựng",
    href: "/learn/vocabulary",
    aliases: ["/learn/review"],
    icon: BookOpenText,
  },
  { label: "Ngữ pháp", href: "/learn/grammar", aliases: [], icon: TextQuote },
  { label: "Chủ đề", href: "/learn/topics", aliases: [], icon: NotebookText },
  {
    label: readingMessages.navigation,
    href: "/learn/reading",
    aliases: [],
    icon: BookText,
  },
]

export function LearnNavigation() {
  const pathname = usePathname()
  const { state } = useCurrentLearningProfile()
  const profile = state.current?.profile

  return (
    <header className="space-y-2">
      <div className="flex min-h-8 flex-wrap items-center justify-between gap-x-3">
        <div className="flex items-baseline gap-3">
          <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">
            Học
          </h1>
          {profile ? (
            <span className="text-sm text-muted-foreground">
              {languageLabel(profile.targetLanguage)}
            </span>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-x-4">
          <Link
            href="/learn/audio-credits"
            className="inline-flex min-h-11 items-center rounded-sm text-xs font-medium text-muted-foreground hover:text-primary sm:min-h-8"
          >
            Nguồn âm thanh
          </Link>
          <Link
            href="/learn?view=languages"
            className="inline-flex min-h-11 items-center rounded-sm text-xs font-medium text-muted-foreground hover:text-primary sm:min-h-8"
          >
            Khám phá ngôn ngữ
          </Link>
        </div>
      </div>
      <nav
        aria-label="Nội dung học"
        className="flex items-center gap-1 overflow-x-auto border-b border-border [scrollbar-width:none] sm:gap-4 [&::-webkit-scrollbar]:hidden"
      >
        {sections.map(({ label, href, aliases, icon: Icon }) => {
          const active = [href, ...aliases].some(
            (route) => pathname === route || pathname.startsWith(route + "/")
          )
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-h-11 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap border-b-2 border-transparent px-2.5 text-sm font-medium text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring sm:min-h-10 sm:px-3",
                active && "border-primary text-primary"
              )}
            >
              <Icon aria-hidden="true" className="hidden size-4 sm:block" />
              {label}
            </Link>
          )
        })}
      </nav>
    </header>
  )
}
