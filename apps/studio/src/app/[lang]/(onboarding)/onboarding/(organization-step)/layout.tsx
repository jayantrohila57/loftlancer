import type { ReactNode } from "react"
import { StudioOnboardingOrganizationHeader } from "@/shared/onboarding/studio-onboarding-organization-header.client"
import { StudioOnboardingStepLayout } from "@/shared/onboarding/studio-onboarding-step-layout"

export default function OrganizationStepLayout({
  children,
}: {
  readonly children: ReactNode
}) {
  return (
    <StudioOnboardingStepLayout
      header={<StudioOnboardingOrganizationHeader />}
      step="organization"
    >
      {children}
    </StudioOnboardingStepLayout>
  )
}
