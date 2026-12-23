import { Spinner } from "@packages/ui/components/spinner"
import { Suspense } from "react"
import { requireStudioOnboardingStep } from "@/shared/onboarding/studio-onboarding.guard.server"
import { StudioOnboardingStepHeader } from "@/shared/onboarding/studio-onboarding-step-header.client"
import { StudioOnboardingStepLayout } from "@/shared/onboarding/studio-onboarding-step-layout"
import type { LangLayoutProps } from "@/shared/types/studio.app.types"

async function PlanStepLayoutContent({ children, params }: LangLayoutProps) {
  const { lang } = await params
  await requireStudioOnboardingStep(lang, "plan")

  return (
    <StudioOnboardingStepLayout
      header={<StudioOnboardingStepHeader step="plan" />}
      step="plan"
    >
      {children}
    </StudioOnboardingStepLayout>
  )
}

export default function PlanStepLayout(props: LangLayoutProps) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-0 flex-1 items-center justify-center">
          <Spinner />
        </div>
      }
    >
      <PlanStepLayoutContent {...props} />
    </Suspense>
  )
}
