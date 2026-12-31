import type { ReactNode } from "react"
import { StudioOnboardingJoinAside } from "@/shared/onboarding/studio-onboarding-join-aside.client"
import { StudioOnboardingJoinFooter } from "@/shared/onboarding/studio-onboarding-join-footer.client"
import { StudioOnboardingJoinHeader } from "@/shared/onboarding/studio-onboarding-join-header.client"
import { StudioOnboardingPlanSelectionProvider } from "@/shared/onboarding/studio-onboarding-plan-selection.client"

export default function JoinOnboardingLayout({
  children,
}: {
  readonly children: ReactNode
}) {
  return (
    <StudioOnboardingPlanSelectionProvider>
      <div className="mx-auto flex min-h-0 w-full max-w-[90rem] flex-1 flex-col md:flex-row">
        <StudioOnboardingJoinAside />
        <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-background">
          <StudioOnboardingJoinHeader />
          <main className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain px-5 pt-4 pb-6 sm:px-6">
            {children}
          </main>
          <StudioOnboardingJoinFooter />
        </div>
      </div>
    </StudioOnboardingPlanSelectionProvider>
  )
}
