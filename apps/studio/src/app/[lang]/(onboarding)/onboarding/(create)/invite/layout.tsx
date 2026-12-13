import type { ReactNode } from "react"
import { StudioOnboardingStepHeader } from "@/shared/onboarding/studio-onboarding-step-header.client"
import { StudioOnboardingStepLayout } from "@/shared/onboarding/studio-onboarding-step-layout"

export default function InviteStepLayout({
  children,
}: {
  readonly children: ReactNode
}) {
  return (
    <StudioOnboardingStepLayout
      header={<StudioOnboardingStepHeader step="invite" />}
      step="invite"
    >
      {children}
    </StudioOnboardingStepLayout>
  )
}
