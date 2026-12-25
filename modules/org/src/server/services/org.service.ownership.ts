import { getDb } from "@packages/drizzle"
import { member, organization } from "@packages/drizzle/schema"
import { logger } from "@packages/logger/server"
import { ORPCError } from "@packages/orpc/server"
import { and, eq } from "drizzle-orm"
import { resolveOwnershipTransfer } from "../../utils/org.ownership-policy"
import { recordManagementEvent } from "./org.service.management-history"

export async function transferOrganizationOwnership(input: {
  organizationId: string
  actorUserId: string
  targetMemberId: string
}) {
  const db = getDb()
  if (!db)
    throw new ORPCError("SERVICE_UNAVAILABLE", {
      message: "Database unavailable.",
    })
  await db.transaction(async (tx) => {
    const [org] = await tx
      .select({ id: organization.id })
      .from(organization)
      .where(eq(organization.id, input.organizationId))
      .for("update")
    if (!org)
      throw new ORPCError("FORBIDDEN", { message: "Organization unavailable." })
    const memberships = await tx
      .select({ id: member.id, userId: member.userId, role: member.role })
      .from(member)
      .where(eq(member.organizationId, input.organizationId))
      .orderBy(member.id)
      .for("update")
    const decision = resolveOwnershipTransfer(
      memberships,
      input.actorUserId,
      input.targetMemberId
    )
    if (decision.status === "forbidden") {
      throw new ORPCError("FORBIDDEN", {
        message: "Only the current owner can transfer ownership.",
      })
    }
    if (decision.status !== "ok") {
      throw new ORPCError("BAD_REQUEST", {
        message: "Choose a different existing member.",
      })
    }
    await tx
      .update(member)
      .set({ role: "owner" })
      .where(
        and(
          eq(member.organizationId, input.organizationId),
          eq(member.id, decision.targetId)
        )
      )
    await tx
      .update(member)
      .set({ role: "admin" })
      .where(
        and(
          eq(member.organizationId, input.organizationId),
          eq(member.id, decision.actorId)
        )
      )
    await recordManagementEvent(
      {
        organizationId: input.organizationId,
        actorUserId: input.actorUserId,
        action: "organization.ownership.transferred",
        subjectId: decision.targetUserId,
        previousRole: decision.targetRole,
        nextRole: "owner",
      },
      tx
    )
  })
  logger.info("org.ownership.transferred", {
    app: "studio",
    module: "org",
    outcome: "success",
    output: {
      organizationId: input.organizationId,
      actorUserId: input.actorUserId,
      targetMemberId: input.targetMemberId,
    },
  })
}
