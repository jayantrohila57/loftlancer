import type { Db } from "@packages/drizzle"
import { orgAiUsagePolicy, organization } from "@packages/drizzle/schema"
import { ORPCError } from "@packages/orpc/server"
import { eq } from "drizzle-orm"
import { AI_MONTHLY_CAP_MAX } from "../../utils/validation/ai-usage.limits-alerts.schema"

type PolicyExecutor = Db | Parameters<Parameters<Db["transaction"]>[0]>[0]

export type OrgAiUsagePolicyRow = {
  alertLowBalanceEnabled: boolean
  alertVeryLowBalanceEnabled: boolean
  alertDepletedEnabled: boolean
  monthlySpendCapEnabled: boolean
  monthlySpendCapCredits: number | null
  updatedAt: Date
}

const defaultPolicy = (): OrgAiUsagePolicyRow => ({
  alertLowBalanceEnabled: true,
  alertVeryLowBalanceEnabled: true,
  alertDepletedEnabled: true,
  monthlySpendCapEnabled: false,
  monthlySpendCapCredits: null,
  updatedAt: new Date(),
})

export async function readOrgAiUsagePolicy(input: {
  db: PolicyExecutor
  organizationId: string
}): Promise<OrgAiUsagePolicyRow> {
  const [row] = await input.db
    .select({
      alertLowBalanceEnabled: orgAiUsagePolicy.alertLowBalanceEnabled,
      alertVeryLowBalanceEnabled: orgAiUsagePolicy.alertVeryLowBalanceEnabled,
      alertDepletedEnabled: orgAiUsagePolicy.alertDepletedEnabled,
      monthlySpendCapEnabled: orgAiUsagePolicy.monthlySpendCapEnabled,
      monthlySpendCapCredits: orgAiUsagePolicy.monthlySpendCapCredits,
      updatedAt: orgAiUsagePolicy.updatedAt,
    })
    .from(orgAiUsagePolicy)
    .where(eq(orgAiUsagePolicy.organizationId, input.organizationId))
    .limit(1)
  return row ?? defaultPolicy()
}

export async function upsertOrgAiUsagePolicy(input: {
  db: Db
  organizationId: string
  patch: Partial<
    Pick<
      OrgAiUsagePolicyRow,
      | "alertLowBalanceEnabled"
      | "alertVeryLowBalanceEnabled"
      | "alertDepletedEnabled"
      | "monthlySpendCapEnabled"
      | "monthlySpendCapCredits"
    >
  >
}) {
  return input.db.transaction(async (db) => {
    // Lock the parent even before the first policy row exists, then validate the
    // merged state and persist it atomically. Concurrent partial edits cannot
    // overwrite each other or leave an enabled cap without a positive amount.
    const [org] = await db
      .select({ id: organization.id })
      .from(organization)
      .where(eq(organization.id, input.organizationId))
      .for("update")
    if (!org)
      throw new ORPCError("FORBIDDEN", { message: "Organization unavailable." })
    const scope = { db, organizationId: input.organizationId }
    const existing = await readOrgAiUsagePolicy(scope)
    const next = { ...existing, ...input.patch }
    if (
      next.monthlySpendCapEnabled &&
      (typeof next.monthlySpendCapCredits !== "number" ||
        !Number.isSafeInteger(next.monthlySpendCapCredits) ||
        next.monthlySpendCapCredits <= 0 ||
        next.monthlySpendCapCredits > AI_MONTHLY_CAP_MAX)
    ) {
      throw new ORPCError("BAD_REQUEST", {
        message: "Set a monthly credit cap when the cap is enabled.",
        data: { code: "INVALID_INPUT" },
      })
    }
    await db
      .insert(orgAiUsagePolicy)
      .values({
        organizationId: input.organizationId,
        alertLowBalanceEnabled: next.alertLowBalanceEnabled,
        alertVeryLowBalanceEnabled: next.alertVeryLowBalanceEnabled,
        alertDepletedEnabled: next.alertDepletedEnabled,
        monthlySpendCapEnabled: next.monthlySpendCapEnabled,
        monthlySpendCapCredits: next.monthlySpendCapEnabled
          ? next.monthlySpendCapCredits
          : null,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: orgAiUsagePolicy.organizationId,
        set: {
          alertLowBalanceEnabled: next.alertLowBalanceEnabled,
          alertVeryLowBalanceEnabled: next.alertVeryLowBalanceEnabled,
          alertDepletedEnabled: next.alertDepletedEnabled,
          monthlySpendCapEnabled: next.monthlySpendCapEnabled,
          monthlySpendCapCredits: next.monthlySpendCapEnabled
            ? next.monthlySpendCapCredits
            : null,
          updatedAt: new Date(),
        },
      })
    return readOrgAiUsagePolicy(scope)
  })
}
