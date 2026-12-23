import { Spinner } from "@packages/ui/components/spinner"
import { Suspense } from "react"
import { requireStudioOnboardingStep } from "@/shared/onboarding/studio-onboarding.guard.server"
import { StudioOnboardingInviteTabs } from "@/shared/onboarding/studio-onboarding-invite-step.client"
import { StudioOnboardingStepHeader } from "@/shared/onboarding/studio-onboarding-step-header.client"
import { StudioOnboardingStepLayout } from "@/shared/onboarding/studio-onboarding-step-layout"
import type { LangLayoutProps } from "@/shared/types/studio.app.types"

async function InviteStepLayoutContent({ children, params }: LangLayoutProps) {
  const { lang } = await params
  await requireStudioOnboardingStep(lang, "invite")

  return (
    <StudioOnboardingStepLayout
      header={
        <StudioOnboardingStepHeader step="invite">
          <StudioOnboardingInviteTabs />
        </StudioOnboardingStepHeader>
      }
      step="invite"
    >
      {children}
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
