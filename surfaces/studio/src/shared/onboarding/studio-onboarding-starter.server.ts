import "server-only"

import { isOrganizationOwnerRole } from "@modules/org/utils/org.member-role"
import { getDb } from "@packages/drizzle"
import {
  member,
  orgEntitlement,
  studioOnboardingProgress,
  user,
} from "@packages/drizzle/schema"
import {
  emitOperationalMetric,
  logger,
  withLoggedOperation,
} from "@packages/logger/server"
import { ORPCError } from "@packages/orpc/server"
import { and, eq } from "drizzle-orm"

/** Starter is already provisioned locally on organization creation. Never create,
 * sync, grant, downgrade, or change billing entitlements in onboarding. */
export async function completeStarterOnboardingLocally(input: {
  userId: string
  organizationId: string
}) {
  const db = getDb()
  if (!db)
    throw new ORPCError("SERVICE_UNAVAILABLE", {
      data: { code: "onboarding.starter_unavailable" },
    })
  await withLoggedOperation(
    "studio.onboarding.starter",
    { app: "studio", module: "onboarding", procedure: "starter" },
    async () => {
      const started = Date.now()
      logger.info("onboarding.starter.started")
      const changed = await withLoggedOperation(
        "db.onboarding.starter",
        {
          app: "studio",
          module: "onboarding",
          procedure: "starter.transaction",
        },
        async () =>
          db.transaction(async (tx) => {
            const [actor] = await tx
              .select({ id: user.id })
              .from(user)
              .where(eq(user.id, input.userId))
              .for("update")
            if (!actor)
              throw new ORPCError("UNAUTHORIZED", {
                data: { code: "onboarding.starter_forbidden" },
              })
            const [membership] = await tx
              .select({ role: member.role })
              .from(member)
              .where(
                and(
                  eq(member.userId, input.userId),
                  eq(member.organizationId, input.organizationId)
                )
              )
              .for("update")
            if (!membership || !isOrganizationOwnerRole(membership.role))
              throw new ORPCError("FORBIDDEN", {
                data: { code: "onboarding.starter_forbidden" },
              })
            const [entitlement] = await tx
              .select({
                planTier: orgEntitlement.planTier,
                subscriptionStatus: orgEntitlement.subscriptionStatus,
              })
              .from(orgEntitlement)
              .where(eq(orgEntitlement.organizationId, input.organizationId))
              .for("update")
            if (
              entitlement?.planTier !== "free" ||
              entitlement.subscriptionStatus !== "active"
            )
              throw new ORPCError("CONFLICT", {
                data: { code: "onboarding.starter_unavailable" },
              })
            const [progress] = await tx
              .select()
              .from(studioOnboardingProgress)
              .where(eq(studioOnboardingProgress.userId, input.userId))
              .for("update")
            if (
              progress?.finishedAt ||
              progress?.completedSteps.includes("plan")
            ) {
              if (progress.planTier !== "free")
                throw new ORPCError("CONFLICT", {
                  data: { code: "onboarding.starter_unavailable" },
                })
              return false
            }
            // Membership in the server-selected owned organization proves creation.
            // Preserve recorded steps; never undo an already completed wizard.
            const completedSteps = [
              ...new Set([
                ...(progress?.completedSteps ?? []),
                "organization",
                "plan",
              ]),
            ]
            if (progress) {
              await tx
                .update(studioOnboardingProgress)
                .set({ completedSteps, planTier: "free" })
                .where(eq(studioOnboardingProgress.userId, input.userId))
            } else {
              await tx.insert(studioOnboardingProgress).values({
                userId: input.userId,
                completedSteps,
                planTier: "free",
              })
            }
            return true
          })
      )
      if (changed) {
        emitOperationalMetric("loftlancer.onboarding.starter_activated", 1)
        emitOperationalMetric(
          "loftlancer.onboarding.starter_duration_ms",
          Date.now() - started
        )
      }
      logger.info("onboarding.starter.completed", { outcome: "success" })
    }
  )
}
