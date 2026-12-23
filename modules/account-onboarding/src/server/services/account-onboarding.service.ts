import { beginActivity, recordActivity } from "@modules/activity/server"
import { logger } from "@packages/logger/server"
import { createError, createSuccess } from "@packages/orpc"
import {
  buildProgressView,
  isOnboardingFinished,
  stepsNeedingAutoPersistence,
} from "../../utils/account-onboarding.resolve"
import {
  canSkipOnboardingStep,
  isAccountOnboardingStepId,
} from "../../utils/constants/account-onboarding.steps"
import type { AccountOnboardingProgressView } from "../../utils/types/account-onboarding.progress.types"
import {
  ensureAccountOnboardingRow,
  readAccountOnboardingHeader,
  readAccountOnboardingSteps,
  setAccountOnboardingCompleted,
  setAccountOnboardingDismissed,
  upsertAccountOnboardingStep,
} from "../repositories/account-onboarding.repository"
import { acknowledgeDefaultPrivacyPreferences } from "../shared/account-onboarding.acknowledge-privacy"
import { loadAccountOnboardingSignals } from "../shared/account-onboarding.signals"

type SessionAuth = {
  readonly user: { readonly id: string }
}

async function syncAutoSteps(
  userId: string,
  progress: AccountOnboardingProgressView,
  records: ReadonlyMap<
    string,
    import("../../utils/types/account-onboarding.progress.types").AccountOnboardingStepRecord
  >
) {
  const pending = stepsNeedingAutoPersistence(progress, records)
  for (const entry of pending) {
    if (!isAccountOnboardingStepId(entry.stepId)) continue
    await upsertAccountOnboardingStep({
      userId,
      stepId: entry.stepId,
      status: "completed",
      resolution: entry.resolution,
    })
  }
}

async function maybeMarkFinished(
  userId: string,
  progress: AccountOnboardingProgressView
) {
  if (!progress.finished) return
  const header = await readAccountOnboardingHeader(userId)
  if (header.completedAt) return
  await setAccountOnboardingCompleted(userId, new Date())
}

async function loadProgressForUser(
  userId: string
): Promise<AccountOnboardingProgressView> {
  await ensureAccountOnboardingRow(userId)
  const [header, records, signals] = await Promise.all([
    readAccountOnboardingHeader(userId),
    readAccountOnboardingSteps(userId),
    loadAccountOnboardingSignals(userId),
  ])

  let progress = buildProgressView({
    dismissedAt: header.dismissedAt,
    completedAt: header.completedAt,
    records,
    signals,
  })

  await syncAutoSteps(userId, progress, records)
  const refreshedRecords = await readAccountOnboardingSteps(userId)
  progress = buildProgressView({
    dismissedAt: header.dismissedAt,
    completedAt: header.completedAt,
    records: refreshedRecords,
    signals,
  })

  if (
    isOnboardingFinished(progress.steps, signals.emailVerified) &&
    !header.completedAt
  ) {
    await setAccountOnboardingCompleted(userId, new Date())
    progress = {
      ...progress,
      finished: true,
      visible: header.dismissedAt == null ? false : progress.visible,
      completedAt: new Date().toISOString(),
    }
  }

  return progress
}

export const accountOnboardingService = {
  async getProgress(auth: SessionAuth) {
    try {
      const data = await loadProgressForUser(auth.user.id)
      return createSuccess(data, "Account onboarding progress loaded.")
    } catch {
      logger.error("service.failed", {
        app: "auth",
        module: "account-onboarding",
        outcome: "error",
        errorCode: "ONBOARDING_UNAVAILABLE",
      })
      return createError("Could not load account onboarding.", {
        code: "ONBOARDING_UNAVAILABLE",
      })
    }
  },

  async completeStep(auth: SessionAuth, stepId: string) {
    if (!isAccountOnboardingStepId(stepId)) {
      return createError("Unknown onboarding step.", { code: "INVALID_INPUT" })
    }

    try {
      const signals = await loadAccountOnboardingSignals(auth.user.id)
      if (stepId === "account.verify-email" && !signals.emailVerified) {
        return createError("Verify your email before completing this step.", {
          code: "STEP_BLOCKED",
        })
      }

      if (stepId === "account.review-privacy") {
        await acknowledgeDefaultPrivacyPreferences(auth.user.id)
      }

      const activity = beginActivity({
        actionId: "account.onboarding.step.complete",
        ownerUserId: auth.user.id,
        actor: { type: "user", userId: auth.user.id },
      })

      await upsertAccountOnboardingStep({
        userId: auth.user.id,
        stepId,
        status: "completed",
        resolution: "explicit",
      })

      await recordActivity(activity, {
        outcome: "success",
        sourceApp: "auth",
        sourceModule: "account-onboarding",
        metadata: { stepId },
      })

      const data = await loadProgressForUser(auth.user.id)
      await maybeMarkFinished(auth.user.id, data)
      const finalProgress = await loadProgressForUser(auth.user.id)
      return createSuccess(finalProgress, "Step completed.")
    } catch {
      return createError("Could not complete onboarding step.", {
        code: "ONBOARDING_UPDATE_FAILED",
      })
    }
  },

  async skipStep(auth: SessionAuth, stepId: string) {
    if (!isAccountOnboardingStepId(stepId)) {
      return createError("Unknown onboarding step.", { code: "INVALID_INPUT" })
    }

    const signals = await loadAccountOnboardingSignals(auth.user.id)
    if (!canSkipOnboardingStep(stepId, signals.emailVerified)) {
      return createError("This step cannot be skipped.", {
        code: "STEP_NOT_SKIPPABLE",
      })
    }

    try {
      const activity = beginActivity({
        actionId: "account.onboarding.step.skip",
        ownerUserId: auth.user.id,
        actor: { type: "user", userId: auth.user.id },
      })

      await upsertAccountOnboardingStep({
        userId: auth.user.id,
        stepId,
        status: "skipped",
        resolution: "explicit",
      })

      await recordActivity(activity, {
        outcome: "success",
        sourceApp: "auth",
        sourceModule: "account-onboarding",
        metadata: { stepId },
      })

      const data = await loadProgressForUser(auth.user.id)
      await maybeMarkFinished(auth.user.id, data)
      const finalProgress = await loadProgressForUser(auth.user.id)
      return createSuccess(finalProgress, "Step skipped.")
    } catch {
      return createError("Could not skip onboarding step.", {
        code: "ONBOARDING_UPDATE_FAILED",
      })
    }
  },

  async dismiss(auth: SessionAuth) {
    try {
      await ensureAccountOnboardingRow(auth.user.id)
      const activity = beginActivity({
        actionId: "account.onboarding.dismiss",
        ownerUserId: auth.user.id,
        actor: { type: "user", userId: auth.user.id },
      })
      await setAccountOnboardingDismissed(auth.user.id, true)
      await recordActivity(activity, {
        outcome: "success",
        sourceApp: "auth",
        sourceModule: "account-onboarding",
      })
      const data = await loadProgressForUser(auth.user.id)
      return createSuccess(data, "Onboarding dismissed.")
    } catch {
      return createError("Could not dismiss onboarding.", {
        code: "ONBOARDING_UPDATE_FAILED",
      })
    }
  },

  async resume(auth: SessionAuth) {
    try {
      await ensureAccountOnboardingRow(auth.user.id)
      const activity = beginActivity({
        actionId: "account.onboarding.resume",
        ownerUserId: auth.user.id,
        actor: { type: "user", userId: auth.user.id },
      })
      await setAccountOnboardingDismissed(auth.user.id, false)
      await recordActivity(activity, {
        outcome: "success",
        sourceApp: "auth",
        sourceModule: "account-onboarding",
      })
      const data = await loadProgressForUser(auth.user.id)
      return createSuccess(data, "Onboarding resumed.")
    } catch {
      return createError("Could not resume onboarding.", {
        code: "ONBOARDING_UPDATE_FAILED",
      })
    }
  },
}
