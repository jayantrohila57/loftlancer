import { getDb } from "@packages/drizzle"
import { member, user } from "@packages/drizzle/schema"
import { ORPCError } from "@packages/orpc/server"
import { and, asc, count, eq, or, sql } from "drizzle-orm"
import { canManageOrganizationMembers } from "../../utils/org.member-role"

export async function listOrganizationManagementMembers(input: {
  organizationId: string
  actorUserId: string
  search: string
  page: number
  pageSize: number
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
  if (!membership || !canManageOrganizationMembers(membership.role)) {
    throw new ORPCError("FORBIDDEN", {
      message: "Member management access required.",
    })
  }
  const query = input.search.trim()
  const where = and(
    eq(member.organizationId, input.organizationId),
    query
      ? or(
          sql<boolean>`strpos(lower(${user.name}), lower(${query})) > 0`,
          sql<boolean>`strpos(lower(${user.email}), lower(${query})) > 0`
        )
      : undefined
  )
  const [total] = await db
    .select({ count: count() })
    .from(member)
    .innerJoin(user, eq(user.id, member.userId))
    .where(where)
  const page = Math.max(
    1,
    Math.min(input.page, Math.ceil((total?.count ?? 0) / input.pageSize))
  )
  const rows = await db
    .select({
      id: member.id,
      userId: member.userId,
      role: member.role,
      name: user.name,
      email: user.email,
      image: user.image,
      createdAt: member.createdAt,
    })
    .from(member)
    .innerJoin(user, eq(user.id, member.userId))
    .where(where)
    .orderBy(asc(user.name), asc(member.id))
    .limit(input.pageSize)
    .offset((page - 1) * input.pageSize)
  return {
    members: rows,
    total: total?.count ?? 0,
    page,
    pageSize: input.pageSize,
  }
}
