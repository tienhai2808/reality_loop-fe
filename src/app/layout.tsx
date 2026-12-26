import { TodayQueryScope } from "@/features/today/model/today-query-scope"
import { ReadingPracticeProvider } from "@/features/reading/model/reading-practice-context"
import type { Metadata } from "next"

import { AuthProvider } from "@/features/auth/model/auth-context"
import { TopicPracticeProvider } from "@/features/learning-topics/model/topic-practice-context"
import { CurrentLearningProfileProvider } from "@/features/learning-profile/hooks/use-current-learning-profile"
import { ThemeProvider } from "@/components/shared/theme-provider"
import { Toaster } from "@/components/ui/sonner"
import { googleSansFlex, notoSansJP } from "@/styles/fonts"
import "./globals.css"

export const metadata: Metadata = {
  title: {
    default: "Reality Loop",
    template: "%s · Reality Loop",
  },
  description: "Luyện ngôn ngữ để dùng trong đời sống.",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="vi"
      suppressHydrationWarning
      className={`${googleSansFlex.variable} ${notoSansJP.variable} h-full`}
    >
      <body>
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <AuthProvider>
            <TodayQueryScope />
            <CurrentLearningProfileProvider>
              <ReadingPracticeProvider>
                <TopicPracticeProvider>{children}</TopicPracticeProvider>
              </ReadingPracticeProvider>
            </CurrentLearningProfileProvider>
          </AuthProvider>
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  )
}
