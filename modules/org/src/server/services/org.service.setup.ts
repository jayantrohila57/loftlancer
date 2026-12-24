import { getDb } from "@packages/drizzle"
import { member, organization } from "@packages/drizzle/schema"
import { createSuccess } from "@packages/orpc"
import { ORPCError } from "@packages/orpc/server"
import { and, eq } from "drizzle-orm"
import { canEditOrganizationSettings } from "../../utils/org.member-role"
import type { SetupPatch } from "../../utils/org.setup-merge"
import { mergeSetup } from "../../utils/org.setup-merge"
import { provisionOrganizationSetupV2 } from "../repositories/org.repository.setup-provision"
import { readOrganizationSetupV2 } from "../repositories/org.repository.setup-read"
import { recordManagementEvent } from "./org.service.management-history"

export const orgSetupService = {
  async get({ organizationId }: { organizationId: string }) {
    const setup = await readOrganizationSetupV2(organizationId)
    return createSuccess({ setup }, "Organization setup loaded.")
  },
  async patch(input: {
    organizationId: string
    patch: SetupPatch
    actorUserId: string
  }) {
    const setup = await saveOrganizationSetupDraft(input)
    return createSuccess({ setup }, "Organization setup updated.")
  },
}

/** Editable draft, including a minimally-created organization with missing sections. */
export async function readOrganizationSetupDraft(organizationId: string) {
  return readOrganizationSetupV2(organizationId, { allowPartial: true })
}

/** Explicit tenant and current membership, serialized profile writes. */
export async function saveOrganizationSetupDraft(input: {
  organizationId: string
  actorUserId: string
  patch: SetupPatch
}) {
  const db = getDb()
  if (!db)
    throw new ORPCError("SERVICE_UNAVAILABLE", {
      message: "Database unavailable.",
    })
  return db.transaction(async (tx) => {
    const [org] = await tx
      .select({ id: organization.id })
      .from(organization)
      .where(eq(organization.id, input.organizationId))
      .for("update")
    if (!org)
      throw new ORPCError("FORBIDDEN", { message: "Organization unavailable." })
    const [membership] = await tx
      .select({ role: member.role })
      .from(member)
      .where(
        and(
          eq(member.organizationId, input.organizationId),
          eq(member.userId, input.actorUserId)
        )
      )
      .for("update")
    if (!membership || !canEditOrganizationSettings(membership.role)) {
      throw new ORPCError("FORBIDDEN", {
        message: "Only owners and admins can edit organization settings.",
      })
    }
    const current = await readOrganizationSetupV2(input.organizationId, {
      allowPartial: true,
      executor: tx,
    })
    if (!current)
      throw new ORPCError("SERVICE_UNAVAILABLE", {
        message: "Organization settings unavailable.",
      })
    const setup = mergeSetup(current, input.patch)
    await provisionOrganizationSetupV2({
      organizationId: input.organizationId,
      setup,
      tx,
    })
    await recordManagementEvent(
      {
        organizationId: input.organizationId,
        actorUserId: input.actorUserId,
        action: "organization.profile.updated",
      },
      tx
    )
    return setup
  })
}
