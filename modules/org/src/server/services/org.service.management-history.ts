import type { Db } from "@packages/drizzle"
import { getDb } from "@packages/drizzle"
import type { OrganizationManagementAction } from "@packages/drizzle/schema"
import {
  member,
  organizationManagementEvent,
  user,
} from "@packages/drizzle/schema"
import { logger } from "@packages/logger/server"
import { ORPCError } from "@packages/orpc/server"
import { and, count, desc, eq } from "drizzle-orm"
import { alias } from "drizzle-orm/pg-core"
import { canEditOrganizationSettings } from "../../utils/org.member-role"

type Transaction = Parameters<Parameters<Db["transaction"]>[0]>[0]
type Event = {
  organizationId: string
  actorUserId: string
  action: OrganizationManagementAction
  subjectId?: string
  previousRole?: string
  nextRole?: string
}
export async function recordManagementEvent(
  event: Event,
  executor?: Transaction
) {
  const db = executor ?? getDb()
  if (!db) throw new Error("Organization management history is unavailable.")
  await db
    .insert(organizationManagementEvent)
    .values({ id: crypto.randomUUID(), ...event })
}

/** Plugin after-hooks are not shared DB transactions. Record observed successes; log recording failures separately. */
export async function recordObservedManagementEvent(event: Event) {
  try {
    await recordManagementEvent(event)
  } catch {
    logger.error("org.management_history.record_failed", {
      module: "org",
      outcome: "error",
      output: { organizationId: event.organizationId, action: event.action },
    })
  }
}

export async function listManagementHistory(input: {
  organizationId: string
  actorUserId: string
  page: number
}) {
  const db = getDb()
  if (!db)
    throw new ORPCError("SERVICE_UNAVAILABLE", {
      message: "Database unavailable.",
    })
  const [membership] = await db
    .select({ role: member.role })
    .from(member)
    .where(
      and(
        eq(member.organizationId, input.organizationId),
        eq(member.userId, input.actorUserId)
      )
    )
    .limit(1)
  if (!membership || !canEditOrganizationSettings(membership.role))
    throw new ORPCError("FORBIDDEN", {
      message: "Organization history requires owner or admin access.",
    })
  const where = eq(
    organizationManagementEvent.organizationId,
    input.organizationId
  )
  const [countRow] = await db
    .select({ total: count() })
    .from(organizationManagementEvent)
    .where(where)
  const total = countRow?.total ?? 0
  const pageSize = 25
  const page = Math.max(1, Math.min(input.page, Math.ceil(total / pageSize)))
  const subject = alias(user, "management_subject")
  const events = await db
    .select({
      id: organizationManagementEvent.id,
      action: organizationManagementEvent.action,
      actorName: user.name,
      subjectName: subject.name,
      occurredAt: organizationManagementEvent.occurredAt,
      previousRole: organizationManagementEvent.previousRole,
      nextRole: organizationManagementEvent.nextRole,
    })
    .from(organizationManagementEvent)
    .leftJoin(user, eq(user.id, organizationManagementEvent.actorUserId))
    .leftJoin(subject, eq(subject.id, organizationManagementEvent.subjectId))
    .where(where)
    .orderBy(
      desc(organizationManagementEvent.occurredAt),
      desc(organizationManagementEvent.id)
    )
    .limit(pageSize)
    .offset((page - 1) * pageSize)
  return { events, total, page, pageSize }
}
