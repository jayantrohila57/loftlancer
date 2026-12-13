import type { ReactNode } from "react"
import { StudioOnboardingStepHeader } from "@/shared/onboarding/studio-onboarding-step-header.client"
import { StudioOnboardingStepLayout } from "@/shared/onboarding/studio-onboarding-step-layout"

export default function PlanStepLayout({
  children,
}: {
  readonly children: ReactNode
}) {
  return (
    <StudioOnboardingStepLayout
      header={<StudioOnboardingStepHeader step="plan" />}
      step="plan"
    >
      {children}
    </StudioOnboardingStepLayout>
  )
}
