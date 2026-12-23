import { requireSecurityDb } from "@modules/security/server"
import type {
  AccountOnboardingStepResolution,
  AccountOnboardingStepStatus,
} from "@packages/drizzle/schema"
import {
  accountOnboarding,
  accountOnboardingSteps,
} from "@packages/drizzle/schema"
import { eq } from "drizzle-orm"
import type { AccountOnboardingStepId } from "../../utils/constants/account-onboarding.steps"
import type { AccountOnboardingStepRecord } from "../../utils/types/account-onboarding.progress.types"

export async function ensureAccountOnboardingRow(userId: string) {
  const db = requireSecurityDb()
  const [existing] = await db
    .select()
    .from(accountOnboarding)
    .where(eq(accountOnboarding.userId, userId))
    .limit(1)
  if (existing) return existing

  const [inserted] = await db
    .insert(accountOnboarding)
    .values({ userId })
    .onConflictDoNothing()
    .returning()

  if (inserted) return inserted

  const [row] = await db
    .select()
    .from(accountOnboarding)
    .where(eq(accountOnboarding.userId, userId))
    .limit(1)
  if (!row) throw new Error("Account onboarding row missing after insert.")
  return row
}

export async function readAccountOnboardingSteps(userId: string) {
  const rows = await requireSecurityDb()
    .select()
    .from(accountOnboardingSteps)
    .where(eq(accountOnboardingSteps.userId, userId))

  const map = new Map<string, AccountOnboardingStepRecord>()
  for (const row of rows) {
    map.set(row.stepId, {
      status: row.status as AccountOnboardingStepStatus,
      resolution: row.resolution as AccountOnboardingStepResolution,
      recordedAt: row.recordedAt,
    })
  }
  return map
}

export async function upsertAccountOnboardingStep(input: {
  readonly userId: string
  readonly stepId: AccountOnboardingStepId
  readonly status: AccountOnboardingStepStatus
  readonly resolution: AccountOnboardingStepResolution
}) {
  const now = new Date()
  await requireSecurityDb()
    .insert(accountOnboardingSteps)
    .values({
      userId: input.userId,
      stepId: input.stepId,
      status: input.status,
      resolution: input.resolution,
      recordedAt: now,
    })
    .onConflictDoUpdate({
      target: [accountOnboardingSteps.userId, accountOnboardingSteps.stepId],
      set: {
        status: input.status,
        resolution: input.resolution,
        recordedAt: now,
      },
    })
}

export async function setAccountOnboardingDismissed(
  userId: string,
  dismissed: boolean
) {
  const now = new Date()
  await requireSecurityDb()
    .update(accountOnboarding)
    .set({
      dismissedAt: dismissed ? now : null,
      updatedAt: now,
    })
    .where(eq(accountOnboarding.userId, userId))
}

export async function setAccountOnboardingCompleted(
  userId: string,
  completedAt: Date | null
) {
  const now = new Date()
  await requireSecurityDb()
    .update(accountOnboarding)
    .set({
      completedAt,
      updatedAt: now,
    })
    .where(eq(accountOnboarding.userId, userId))
}

export async function readAccountOnboardingHeader(userId: string) {
  const [row] = await requireSecurityDb()
    .select({
      dismissedAt: accountOnboarding.dismissedAt,
      completedAt: accountOnboarding.completedAt,
    })
    .from(accountOnboarding)
    .where(eq(accountOnboarding.userId, userId))
    .limit(1)
  return row ?? { dismissedAt: null, completedAt: null }
}
