import { Spinner } from "@packages/ui/components/spinner"
import { Suspense } from "react"
import { requireStudioOnboardingStep } from "@/shared/onboarding/studio-onboarding.guard.server"
import {
  StudioOnboardingInviteOrganizationProvider,
  StudioOnboardingInviteTabs,
} from "@/shared/onboarding/studio-onboarding-invite-step.client"
import { StudioOnboardingStepHeader } from "@/shared/onboarding/studio-onboarding-step-header.client"
import { StudioOnboardingStepLayout } from "@/shared/onboarding/studio-onboarding-step-layout"
import { redirectStudio } from "@/shared/org/studio-org.redirect"
import type { LangLayoutProps } from "@/shared/types/studio.app.types"

async function InviteStepLayoutContent({ children, params }: LangLayoutProps) {
  const { lang } = await params
  const { organizations } = await requireStudioOnboardingStep(lang, "invite")
  const organization = organizations[0]
  if (!organization) redirectStudio(lang, "/onboarding/organization")

  return (
    <StudioOnboardingStepLayout
      header={
        <StudioOnboardingStepHeader step="invite">
          <StudioOnboardingInviteTabs />
        </StudioOnboardingStepHeader>
      }
      step="invite"
    >
      <StudioOnboardingInviteOrganizationProvider
        organization={{ id: organization.id, role: organization.role }}
      >
        {children}
      </StudioOnboardingInviteOrganizationProvider>
    </StudioOnboardingStepLayout>
  )
}

export default function InviteStepLayout(props: LangLayoutProps) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-0 flex-1 items-center justify-center">
          <Spinner />
        </div>
      }
    >
      <InviteStepLayoutContent {...props} />
    </Suspense>
  )
}
