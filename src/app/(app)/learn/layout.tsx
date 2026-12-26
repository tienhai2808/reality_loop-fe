import { LearnNavigation } from "@/features/learn/components/learn-navigation"
import { CurriculumNavigationProvider } from "@/features/curriculum/model/curriculum-source-context"
import { LearningAudioScope } from "@/features/language-foundations/components/audio/learning-audio-scope"
import { GrammarPracticeHandoffProvider } from "@/features/grammar-practice/model/grammar-practice-handoff"
import { PracticeHandoffProvider } from "@/features/writing-system-practice/model/practice-handoff"
import { VocabularyLearningProvider } from "@/features/vocabulary-learning/model/vocabulary-learning-context"

export default function LearnLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <PracticeHandoffProvider>
      <VocabularyLearningProvider>
        <GrammarPracticeHandoffProvider>
          <div className="min-w-0 space-y-4">
            <LearningAudioScope />
            <LearnNavigation />
            <CurriculumNavigationProvider>
              {children}
            </CurriculumNavigationProvider>
          </div>
        </GrammarPracticeHandoffProvider>
      </VocabularyLearningProvider>
    </PracticeHandoffProvider>
  )
}
