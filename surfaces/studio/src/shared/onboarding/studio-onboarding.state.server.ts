import "server-only"

import { getDb } from "@packages/drizzle"
import {
  studioJoinOnboarding,
  studioOnboardingProgress,
} from "@packages/drizzle/schema"
import {
  emitOperationalMetric,
  logger,
  withLoggedOperation,
} from "@packages/logger/server"
import { eq } from "drizzle-orm"
import type { StudioOnboardingStepId } from "@/shared/onboarding/studio-onboarding.config"
import {
  resolveStudioOnboardingMembership,
  STUDIO_ONBOARDING_STEP_IDS,
  STUDIO_ONBOARDING_STEPS,
  studioOnboardingFirstAccessibleStep,
  studioOnboardingStepIndex,
  studioOnboardingStepPath,
} from "@/shared/onboarding/studio-onboarding.config"
import type { StudioUserOrganization } from "@/shared/org/studio-org.server"
import {
  readAppApi,
  usesUnifiedAppApi,
} from "../../../../auth/src/shared/api/app-read.server"

export type StudioOnboardingPlanTier = "free" | "paid"

export type StudioOnboardingView = {
  readonly completedSteps: ReadonlySet<StudioOnboardingStepId>
  readonly currentStep: StudioOnboardingStepId
  readonly currentStepNumber: number
  readonly totalSteps: number
  readonly progressPercent: number
  readonly finished: boolean
  readonly joinPending: boolean
  readonly organizationSlug: string | null
  readonly planTier: StudioOnboardingPlanTier | null
}

function parseCompletedSteps(
  raw: readonly string[] | null | undefined
): Set<StudioOnboardingStepId> {
  const completed = new Set<StudioOnboardingStepId>()
  for (const id of raw ?? []) {
    if (STUDIO_ONBOARDING_STEP_IDS.includes(id as StudioOnboardingStepId)) {
      completed.add(id as StudioOnboardingStepId)
    }
  }
  return completed
}

async function requireDb() {
  const db = getDb()
  if (!db) {
    throw new Error("Database unavailable.")
  }
  return db
}

export async function readStudioOnboardingProgressRow(userId: string) {
  const db = await requireDb()
  const [row] = await db
    .select()
    .from(studioOnboardingProgress)
    .where(eq(studioOnboardingProgress.userId, userId))
    .limit(1)
  return row ?? null
}

export function buildStudioOnboardingView(
  organizations: readonly StudioUserOrganization[],
  row: Awaited<ReturnType<typeof readStudioOnboardingProgressRow>>,
  join: { organizationId: string | null; finishedAt: Date | null } | null = null
): StudioOnboardingView {
  const completed = parseCompletedSteps(row?.completedSteps)
  const hasOrganization = organizations.length > 0
  if (hasOrganization) {
    completed.add("organization")
  }
  const membership = resolveStudioOnboardingMembership({
    organizations,
    createFinished: row?.finishedAt != null,
    join,
  })
  const currentStep = studioOnboardingFirstAccessibleStep(
    completed,
    hasOrganization
  )
  const currentStepNumber = studioOnboardingStepIndex(currentStep) + 1
  const totalSteps = STUDIO_ONBOARDING_STEPS.length
  const progressPercent = Math.round(
    (Math.max(0, currentStepNumber - 1) / totalSteps) * 100
  )
  const planTier =
    row?.planTier === "free" || row?.planTier === "paid" ? row.planTier : null
  return {
    completedSteps: completed,
    currentStep,
    currentStepNumber,
    totalSteps,
    progressPercent,
    finished: membership.finished,
    joinPending: membership.joinPending,
    organizationSlug: membership.slug,
    planTier,
  }
}

type OnboardingRead = {
  row: Awaited<ReturnType<typeof readStudioOnboardingProgressRow>>
  join: { organizationId: string | null; finishedAt: Date | null } | null
}

export async function loadStudioOnboardingView(
  userId: string,
  organizations: readonly StudioUserOrganization[]
) {
  if (usesUnifiedAppApi()) {
    const { row, join } = await readAppApi<OnboardingRead>("onboarding")
    return buildStudioOnboardingView(organizations, row, join)
  }
  const db = await requireDb()
  const [row, [join]] = await Promise.all([
    readStudioOnboardingProgressRow(userId),
    db
      .select({
        organizationId: studioJoinOnboarding.organizationId,
        finishedAt: studioJoinOnboarding.finishedAt,
      })
      .from(studioJoinOnboarding)
      .where(eq(studioJoinOnboarding.userId, userId))
      .limit(1),
  ])
  return buildStudioOnboardingView(organizations, row, join ?? null)
}

export async function upsertStudioOnboardingProgress(
  userId: string,
  input: {
    readonly completedSteps: readonly StudioOnboardingStepId[]
    readonly finished?: boolean
    readonly planTier?: StudioOnboardingPlanTier | null
  }
) {
  const db = await requireDb()
  const existing = await readStudioOnboardingProgressRow(userId)
  const completedSteps = [...new Set(input.completedSteps)]
  if (existing) {
    await db
      .update(studioOnboardingProgress)
      .set({
        completedSteps,
        planTier:
          input.planTier === undefined ? existing.planTier : input.planTier,
        finishedAt: input.finished ? new Date() : existing.finishedAt,
      })
      .where(eq(studioOnboardingProgress.userId, userId))
    return
  }
  await db.insert(studioOnboardingProgress).values({
    userId,
    completedSteps,
    planTier: input.planTier ?? null,
    finishedAt: input.finished ? new Date() : null,
  })
}

export async function setStudioOnboardingPlanTier(
  userId: string,
  planTier: StudioOnboardingPlanTier
) {
  const existing = await readStudioOnboardingProgressRow(userId)
  const completedSteps = existing?.completedSteps ?? []
  await upsertStudioOnboardingProgress(userId, {
    completedSteps: completedSteps as StudioOnboardingStepId[],
    planTier,
  })
}

export async function markStudioOnboardingStepComplete(
  userId: string,
  stepId: StudioOnboardingStepId,
  organizations: readonly StudioUserOrganization[]
) {
  if (stepId === "invite") {
    const db = await requireDb()
    const started = Date.now()
    await withLoggedOperation(
      "studio.onboarding.finish",
      { app: "studio", module: "onboarding", procedure: "finish" },
      async () => {
        const changed = await db.transaction(async (tx) => {
          const [row] = await tx
            .select()
            .from(studioOnboardingProgress)
            .where(eq(studioOnboardingProgress.userId, userId))
            .for("update")
          if (!row?.completedSteps.includes("plan"))
            throw new Error("Onboarding plan is incomplete.")
          if (row.finishedAt) return false
          const completedSteps = [
            ...new Set([...row.completedSteps, "organization", "invite"]),
          ]
          await tx
            .update(studioOnboardingProgress)
            .set({ completedSteps, finishedAt: new Date() })
            .where(eq(studioOnboardingProgress.userId, userId))
          return true
        })
        if (changed) {
          // Emit only after the transaction committed the first transition.
          emitOperationalMetric("loftlancer.onboarding.completed", 1)
          emitOperationalMetric(
            "loftlancer.onboarding.finish_duration_ms",
            Date.now() - started
          )
          logger.info("onboarding.completed", { outcome: "success" })
        }
      }
    )
    return
  }
  const view = await loadStudioOnboardingView(userId, organizations)
  const completed = new Set(view.completedSteps)
  completed.add(stepId)
  await upsertStudioOnboardingProgress(userId, {
    completedSteps: [...completed],
  })
}

export function studioOnboardingResumePath(view: StudioOnboardingView) {
  if (view.finished && view.organizationSlug) {
    return `/${view.organizationSlug}`
  }
  if (view.joinPending) return "/onboarding/join/finish"
  return studioOnboardingStepPath(view.currentStep)
}
