import type { ReactNode } from "react"
import { Suspense } from "react"
import { StudioOnboardingSteps } from "@/shared/onboarding/studio-onboarding-steps.client"
import { StudioOnboardingStepsServer } from "@/shared/onboarding/studio-onboarding-steps.server"

export default function OnboardingStepsLayout({
  children,
}: {
  readonly children: ReactNode
}) {
  return (
    <div className="flex min-h-0 flex-1 flex-col md:flex-row">
      <Suspense fallback={<StudioOnboardingSteps />}>
        <StudioOnboardingStepsServer />
      </Suspense>
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">{children}</div>
    </div>
  )
}
