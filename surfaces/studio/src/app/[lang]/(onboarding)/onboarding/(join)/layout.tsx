import type { ReactNode } from "react"
import { StudioOnboardingJoinAside } from "@/shared/onboarding/studio-onboarding-join-aside.client"
import { StudioOnboardingJoinFooter } from "@/shared/onboarding/studio-onboarding-join-footer.client"
import { StudioOnboardingJoinHeader } from "@/shared/onboarding/studio-onboarding-join-header.client"

export default function JoinOnboardingLayout({
  children,
}: {
  readonly children: ReactNode
}) {
  return (
    <div className="flex min-h-0 flex-1 flex-col md:flex-row">
      <StudioOnboardingJoinAside />
      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-background">
        <StudioOnboardingJoinHeader />
        <main className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain px-5 py-5 sm:px-6">
          {children}
        </main>
        <StudioOnboardingJoinFooter />
      </div>
    </div>
  )
}
