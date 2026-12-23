import "server-only"

import { readOnboardingProgress } from "./studio-onboarding-progress.server"
import { StudioOnboardingSteps } from "./studio-onboarding-steps.client"

export async function StudioOnboardingStepsServer() {
  const view = await readOnboardingProgress()
  if (!view) return <StudioOnboardingSteps />
  return (
    <StudioOnboardingSteps
      progress={{
        currentStep: view.currentStep,
        completedSteps: [...view.completedSteps],
        finished: view.finished,
      }}
    />
  )
}
