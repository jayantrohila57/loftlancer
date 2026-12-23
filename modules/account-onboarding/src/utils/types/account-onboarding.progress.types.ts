import type { AccountOnboardingStepId } from "../constants/account-onboarding.steps"

export type AccountOnboardingStepState = "open" | "completed" | "skipped"

export type AccountOnboardingStepResolution = "auto" | "explicit" | null

export type AccountOnboardingStepRecord = {
  readonly status: "completed" | "skipped"
  readonly resolution: "auto" | "explicit"
  readonly recordedAt: Date
}

export type AccountOnboardingDerivationSignals = {
  readonly emailVerified: boolean
  readonly profileTouched: boolean
  readonly privacyReviewed: boolean
  readonly regionalPreferencesSaved: boolean
  readonly appearancePreferencesSaved: boolean
}

export type AccountOnboardingStepView = {
  readonly id: AccountOnboardingStepId
  readonly state: AccountOnboardingStepState
  readonly resolution: AccountOnboardingStepResolution
  readonly canSkip: boolean
  readonly href: string
  readonly recordedAt: string | null
}

export type AccountOnboardingProgressView = {
  readonly visible: boolean
  readonly dismissed: boolean
  readonly finished: boolean
  readonly completedAt: string | null
  readonly dismissedAt: string | null
  readonly resolvedCount: number
  readonly totalCount: number
  readonly steps: readonly AccountOnboardingStepView[]
}
