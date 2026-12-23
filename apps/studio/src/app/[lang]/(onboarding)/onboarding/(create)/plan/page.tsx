import { StudioOnboardingPlanStep } from "@/shared/onboarding/studio-onboarding-plan-step.client"
import { readOnboardingProgress } from "@/shared/onboarding/studio-onboarding-progress.server"

export default async function OnboardingPage() {
  const progress = await readOnboardingProgress()
  return (
    <StudioOnboardingPlanStep
      completed={progress?.completedSteps.has("plan") ?? false}
    />
  )
}
