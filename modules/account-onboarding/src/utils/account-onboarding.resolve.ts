import {
  ACCOUNT_ONBOARDING_STEP_IDS,
  ACCOUNT_ONBOARDING_STEP_ROUTES,
  canSkipOnboardingStep,
} from "./constants/account-onboarding.steps"
import type {
  AccountOnboardingDerivationSignals,
  AccountOnboardingProgressView,
  AccountOnboardingStepRecord,
  AccountOnboardingStepState,
  AccountOnboardingStepView,
} from "./types/account-onboarding.progress.types"

function deriveAutoCompleted(
  stepId: (typeof ACCOUNT_ONBOARDING_STEP_IDS)[number],
  signals: AccountOnboardingDerivationSignals
): boolean {
  switch (stepId) {
    case "account.verify-email":
      return signals.emailVerified
    case "account.profile-identity":
      return signals.profileTouched
    case "account.sign-in-methods":
      return false
    case "account.language-region":
      return signals.regionalPreferencesSaved
    case "account.appearance":
      return signals.appearancePreferencesSaved
    case "account.review-privacy":
      return signals.privacyReviewed
    default:
      return false
  }
}

export function resolveStepState(input: {
  readonly stepId: (typeof ACCOUNT_ONBOARDING_STEP_IDS)[number]
  readonly record: AccountOnboardingStepRecord | null
  readonly signals: AccountOnboardingDerivationSignals
}): {
  readonly state: AccountOnboardingStepState
  readonly resolution: "auto" | "explicit" | null
} {
  if (input.record?.status === "skipped") {
    return { state: "skipped", resolution: null }
  }
  if (input.record?.status === "completed") {
    return {
      state: "completed",
      resolution: input.record.resolution,
    }
  }
  if (deriveAutoCompleted(input.stepId, input.signals)) {
    return { state: "completed", resolution: "auto" }
  }
  return { state: "open", resolution: null }
}

export function countResolvedSteps(
  steps: readonly Pick<AccountOnboardingStepView, "state">[]
): number {
  return steps.filter((step) => step.state !== "open").length
}

export function isOnboardingFinished(
  steps: readonly Pick<AccountOnboardingStepView, "id" | "state">[],
  emailVerified: boolean
): boolean {
  for (const step of steps) {
    if (step.id === "account.verify-email" && !emailVerified) {
      if (step.state !== "completed") return false
      continue
    }
    if (step.state === "open") return false
  }
  return true
}

export function buildProgressView(input: {
  readonly dismissedAt: Date | null
  readonly completedAt: Date | null
  readonly records: ReadonlyMap<string, AccountOnboardingStepRecord>
  readonly signals: AccountOnboardingDerivationSignals
}): AccountOnboardingProgressView {
  const steps: AccountOnboardingStepView[] = ACCOUNT_ONBOARDING_STEP_IDS.map(
    (stepId) => {
      const record = input.records.get(stepId) ?? null
      const { state, resolution } = resolveStepState({
        stepId,
        record,
        signals: input.signals,
      })
      return {
        id: stepId,
        state,
        resolution,
        canSkip: canSkipOnboardingStep(stepId, input.signals.emailVerified),
        href: ACCOUNT_ONBOARDING_STEP_ROUTES[stepId],
        recordedAt: record?.recordedAt.toISOString() ?? null,
      }
    }
  )

  const finished =
    input.completedAt != null ||
    isOnboardingFinished(steps, input.signals.emailVerified)
  const dismissed = input.dismissedAt != null
  const visible = !dismissed && !finished

  return {
    visible,
    dismissed,
    finished,
    completedAt: input.completedAt?.toISOString() ?? null,
    dismissedAt: input.dismissedAt?.toISOString() ?? null,
    resolvedCount: countResolvedSteps(steps),
    totalCount: ACCOUNT_ONBOARDING_STEP_IDS.length,
    steps,
  }
}

export function stepsNeedingAutoPersistence(
  progress: AccountOnboardingProgressView,
  existing: ReadonlyMap<string, AccountOnboardingStepRecord>
): readonly { readonly stepId: string; readonly resolution: "auto" }[] {
  const pending: { stepId: string; resolution: "auto" }[] = []
  for (const step of progress.steps) {
    if (step.state !== "completed" || step.resolution !== "auto") continue
    if (existing.has(step.id)) continue
    pending.push({ stepId: step.id, resolution: "auto" })
  }
  return pending
}
