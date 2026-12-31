import { FREE_OWNED_ORG_LIMIT } from "@modules/org/utils/constants/org.constants.entitlements"
import { APIError } from "@packages/better-auth"
import {
  BILLING_PAID_ORGANIZATION_COUNT,
  bindOrganizationAutumnCustomer,
  trackBillingUsage,
} from "@packages/billing"
import { logger, withLoggedOperation } from "@packages/logger/server"
import type {
  MinimalOrganizationSetup,
  OrganizationSetup,
} from "../../utils/validation/org.create.schema"
import type { OrganizationSetupV2 } from "../../utils/validation/org.setup.schema"

import {
  countOwnedOrganizationsForUser,
  ensureDefaultOrgStorageRoot,
  ensureOrgEntitlementRow,
  loadMaxOwnedOrganizationLimitForUser,
  lockUserForOrgCreate,
  markOrgProvisioningAutumnPending,
  provisionOrganizationSetupRows,
  requireProvisioningDb,
} from "../repositories/org.repository.provisioning"

export async function assertUserCanCreateOwnedOrg(input: { userId: string }) {
  const db = requireProvisioningDb()
  await withLoggedOperation(
    "db.org.eligibility",
    { app: "auth", module: "org", procedure: "organization.eligibility" },
    async () =>
      db.transaction(async (tx) => {
        await lockUserForOrgCreate({ userId: input.userId, tx })
        const ownedCount = await countOwnedOrganizationsForUser({
          userId: input.userId,
          executor: tx,
        })
        const limit = await loadMaxOwnedOrganizationLimitForUser({
          userId: input.userId,
          executor: tx,
          fallback: FREE_OWNED_ORG_LIMIT,
          paidLimit: BILLING_PAID_ORGANIZATION_COUNT,
        })
        if (ownedCount >= limit) {
          throw APIError.from("FORBIDDEN", {
            message: "entitlement.org_limit",
            code: "ENTITLEMENT_ORG_LIMIT",
          })
        }
      })
  )
}

/**
 * Idempotent org bootstrap after Better Auth creates the organization row.
 * Autumn customer binding runs after the DB transaction (deferred on API failure).
 */
export async function provisionOrganizationOnCreate(input: {
  organizationId: string
  setup?: OrganizationSetup | OrganizationSetupV2 | MinimalOrganizationSetup
  organizationName?: string | null
  ownerEmail?: string | null
}) {
  const db = requireProvisioningDb()
  try {
    await withLoggedOperation(
      "db.org.provision",
      { app: "auth", module: "org", procedure: "organization.provision" },
      async () =>
        db.transaction(async (tx) => {
          if (input.setup)
            await provisionOrganizationSetupRows({
              organizationId: input.organizationId,
              setup: input.setup,
              tx,
            })
          await ensureOrgEntitlementRow({
            organizationId: input.organizationId,
            tx,
          })
          await ensureDefaultOrgStorageRoot({
            organizationId: input.organizationId,
            tx,
          })
          await markOrgProvisioningAutumnPending({
            organizationId: input.organizationId,
            tx,
          })
        })
    )
    await bindOrganizationAutumnCustomer({
      organizationId: input.organizationId,
      organizationName: input.organizationName,
      ownerEmail: input.ownerEmail,
    })
    await trackBillingUsage({
      organizationId: input.organizationId,
      featureId: "organization_count",
      value: 1,
      idempotencyKey: `org-create:${input.organizationId}`,
    })
  } catch (error) {
    logger.error("org.provision.failed", {
      app: "auth",
      module: "org",
      outcome: "error",
      errorCode: "org_provision_failed",
    })
    throw error
  }
}
