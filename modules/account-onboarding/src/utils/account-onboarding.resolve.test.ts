import assert from "node:assert/strict"
import { describe, it } from "node:test"

/** Mirrors production rules in account-onboarding.resolve.ts for node:test (no extensionless ESM). */
const STEP_IDS = [
  "account.verify-email",
  "account.profile-identity",
  "account.sign-in-methods",
  "account.language-region",
  "account.appearance",
  "account.review-privacy",
] as const

type Signals = {
  emailVerified: boolean
  profileTouched: boolean
  privacyReviewed: boolean
  regionalPreferencesSaved: boolean
  appearancePreferencesSaved: boolean
}

function deriveAuto(stepId: (typeof STEP_IDS)[number], signals: Signals) {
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

function resolveStepState(
  stepId: (typeof STEP_IDS)[number],
  record: {
    status: "completed" | "skipped"
    resolution: "auto" | "explicit"
  } | null,
  signals: Signals
) {
  if (record?.status === "skipped")
    return { state: "skipped" as const, resolution: null }
  if (record?.status === "completed") {
    return { state: "completed" as const, resolution: record.resolution }
  }
  if (deriveAuto(stepId, signals)) {
    return { state: "completed" as const, resolution: "auto" as const }
  }
  return { state: "open" as const, resolution: null }
}

function isFinished(
  steps: readonly { id: (typeof STEP_IDS)[number]; state: string }[],
  emailVerified: boolean
) {
  for (const step of steps) {
    if (step.id === "account.verify-email" && !emailVerified) {
      if (step.state !== "completed") return false
      continue
    }
    if (step.state === "open") return false
  }
  return true
}

describe("account-onboarding.resolve rules", () => {
  const baseSignals: Signals = {
    emailVerified: false,
    profileTouched: false,
    privacyReviewed: false,
    regionalPreferencesSaved: false,
    appearancePreferencesSaved: false,
  }

  it("auto-completes verify-email when the address is verified", () => {
    const result = resolveStepState("account.verify-email", null, {
      ...baseSignals,
      emailVerified: true,
    })
    assert.equal(result.state, "completed")
    assert.equal(result.resolution, "auto")
  })

  it("counts skipped steps as resolved", () => {
    const result = resolveStepState(
      "account.appearance",
      { status: "skipped", resolution: "explicit" },
      baseSignals
    )
    assert.equal(result.state, "skipped")
  })

  it("requires verify-email when email is not verified", () => {
    const steps = STEP_IDS.map((id) => ({
      id,
      state: resolveStepState(id, null, baseSignals).state,
    }))
    assert.equal(isFinished(steps, false), false)
  })

  it("finishes when each step is completed or skipped", () => {
    const steps = STEP_IDS.map((id) => ({
      id,
      state: id === "account.appearance" ? "skipped" : ("completed" as const),
    }))
    assert.equal(isFinished(steps, true), true)
  })
})
