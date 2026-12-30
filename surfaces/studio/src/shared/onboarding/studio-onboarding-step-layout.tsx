import type { ReactNode } from "react"
import { Suspense } from "react"
import { studioOrgPath } from "@/shared/org/studio-org.paths"
import type { StudioOnboardingStepId } from "./studio-onboarding.config"
import { StudioOnboardingPlanSelectionProvider } from "./studio-onboarding-plan-selection.client"
import { readOnboardingProgress } from "./studio-onboarding-progress.server"
import { StudioOnboardingStepFooter } from "./studio-onboarding-step-footer.client"

async function Footer({ step }: { readonly step: StudioOnboardingStepId }) {
  const progress = await readOnboardingProgress()
  const nextHref =
    step === "organization" && progress?.completedSteps.has("organization")
      ? "/onboarding/plan"
      : step === "plan" && progress?.completedSteps.has("plan")
        ? "/onboarding/invite"
        : step === "invite" && progress?.finished && progress.organizationSlug
          ? studioOrgPath(progress.organizationSlug)
          : undefined
  return <StudioOnboardingStepFooter nextHref={nextHref} step={step} />
}

export function StudioOnboardingStepLayout({
  children,
  header,
  step,
}: {
  readonly children: ReactNode
  readonly header: ReactNode
  readonly step: StudioOnboardingStepId
}) {
  const content = (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-background">
      {header}
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain px-5 py-5 sm:px-6">
        {children}
      </div>
      <Suspense fallback={<StudioOnboardingStepFooter step={step} />}>
        <Footer step={step} />
      </Suspense>
    </div>
  )
  return step === "plan" ? (
    <StudioOnboardingPlanSelectionProvider>
      {content}
    </StudioOnboardingPlanSelectionProvider>
  ) : (
    content
  )
}
