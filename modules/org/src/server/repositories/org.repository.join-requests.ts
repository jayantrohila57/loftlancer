import type { Db } from "@packages/drizzle"
import { getDb } from "@packages/drizzle"
import {
  invitation,
  member,
  organization,
  organizationJoinRequest,
  organizationProfile,
  user,
} from "@packages/drizzle/schema"
import {
  and,
  asc,
  desc,
  eq,
  gt,
  ilike,
  isNull,
  notExists,
  or,
  sql,
} from "drizzle-orm"

function requireDb() {
  const db = getDb()
  if (!db) throw new Error("Database unavailable")
  return db
}

function escapeLikePattern(value: string) {
  return value.replace(/[\\%_]/g, "\\$&")
}

export async function withdrawOrganizationJoinRequest(
  requestId: string,
  userId: string
) {
  const rows = await requireDb()
    .delete(organizationJoinRequest)
    .where(
      and(
        eq(organizationJoinRequest.id, requestId),
        eq(organizationJoinRequest.userId, userId),
        eq(organizationJoinRequest.status, "pending"),
        isNull(organizationJoinRequest.reviewedAt)
      )
    )
    .returning({ id: organizationJoinRequest.id })
  return rows.length > 0
}

export async function searchJoinableOrganizations({
  term,
  userId,
  email,
  type,
  offset = 0,
}: {
  readonly term: string
  readonly userId: string
  readonly email: string
  readonly type?: "freelancer" | "studio" | "agency" | "company"
  readonly offset?: number
}) {
  const db = requireDb()
  const pattern = `%${escapeLikePattern(term)}%`
  const ownMembership = db
    .select({ id: member.id })
    .from(member)
    .where(
      and(eq(member.organizationId, organization.id), eq(member.userId, userId))
    )

  const matches = and(
    or(ilike(organization.name, pattern), ilike(organization.slug, pattern)),
    notExists(ownMembership)
  )
  const totals = await db
    .select({
      type: organizationProfile.type,
      count: sql<number>`count(*)::int`,
    })
    .from(organization)
    .leftJoin(
      organizationProfile,
      eq(organizationProfile.organizationId, organization.id)
    )
    .where(matches)
    .groupBy(organizationProfile.type)
  const counts = { all: 0, freelancer: 0, studio: 0, agency: 0, company: 0 }
  for (const row of totals) {
    counts.all += row.count
    if (row.type) counts[row.type] = row.count
  }
  const organizations = await db
    .select({
      id: organization.id,
      name: organization.name,
      slug: organization.slug,
      type: organizationProfile.type,
      description: organizationProfile.description,
      requestStatus: organizationJoinRequest.status,
      hasInvitation: sql<boolean>`exists (select 1 from invitation i where i.organization_id = ${organization.id} and lower(i.email) = lower(${email}) and i.status = 'pending' and i.expires_at > now())`,
    })
    .from(organization)
    .leftJoin(
      organizationProfile,
      eq(organizationProfile.organizationId, organization.id)
    )
    .leftJoin(
      organizationJoinRequest,
      and(
        eq(organizationJoinRequest.organizationId, organization.id),
        eq(organizationJoinRequest.userId, userId)
      )
    )
    .where(and(matches, type ? eq(organizationProfile.type, type) : undefined))
    .orderBy(asc(organization.name), asc(organization.id))
    .limit(21)
    .offset(offset)
  return {
    organizations: organizations.slice(0, 20),
    counts,
    nextOffset: organizations.length > 20 ? offset + 20 : null,
  }
}

export async function organizationExists(organizationId: string) {
  const db = requireDb()
  const [row] = await db
    .select({ id: organization.id })
    .from(organization)
    .where(eq(organization.id, organizationId))
    .limit(1)
  return Boolean(row)
}

export async function listUserOrganizationJoinRequests(
  userId: string,
  offset = 0,
  type?: "freelancer" | "studio" | "agency" | "company"
) {
  const db = requireDb()
  const base = eq(organizationJoinRequest.userId, userId)
  const totals = await db
    .select({
      type: organizationProfile.type,
      count: sql<number>`count(*)::int`,
    })
    .from(organizationJoinRequest)
    .leftJoin(
      organizationProfile,
      eq(
        organizationProfile.organizationId,
        organizationJoinRequest.organizationId
      )
    )
    .where(base)
    .groupBy(organizationProfile.type)
  const counts = { all: 0, freelancer: 0, studio: 0, agency: 0, company: 0 }
  for (const row of totals) {
    counts.all += row.count
    if (row.type) counts[row.type] = row.count
  }
  const rows = await db
    .select({
      id: organizationJoinRequest.id,
      organizationId: organization.id,
      organizationName: organization.name,
      organizationSlug: organization.slug,
      description: organizationProfile.description,
      type: organizationProfile.type,
      status: organizationJoinRequest.status,
      createdAt: organizationJoinRequest.createdAt,
    })
    .from(organizationJoinRequest)
    .innerJoin(
      organization,
      eq(organization.id, organizationJoinRequest.organizationId)
    )
    .leftJoin(
      organizationProfile,
      eq(organizationProfile.organizationId, organization.id)
    )
    .where(and(base, type ? eq(organizationProfile.type, type) : undefined))
    .orderBy(
      desc(organizationJoinRequest.updatedAt),
      desc(organizationJoinRequest.id)
    )
    .limit(11)
    .offset(offset)
  return {
    requests: rows.slice(0, 10),
    counts,
    nextOffset: rows.length > 10 ? offset + 10 : null,
  }
}

export async function findExistingJoinRequest({
  organizationId,
  userId,
}: {
  readonly organizationId: string
  readonly userId: string
}) {
  const db = requireDb()
  const [row] = await db
    .select()
    .from(organizationJoinRequest)
    .where(
      and(
        eq(organizationJoinRequest.organizationId, organizationId),
        eq(organizationJoinRequest.userId, userId)
      )
    )
    .limit(1)
  return row ?? null
}

export async function isOrganizationMember({
  organizationId,
  userId,
  executor,
}: {
  readonly organizationId: string
  readonly userId: string
  readonly executor?: Pick<Db, "select">
}) {
  const db = executor ?? requireDb()
  const [row] = await db
    .select({ id: member.id })
    .from(member)
    .where(
      and(eq(member.organizationId, organizationId), eq(member.userId, userId))
    )
    .limit(1)
  return Boolean(row)
}

export async function hasPendingOrganizationInvitation({
  organizationId,
  email,
  executor,
}: {
  readonly organizationId: string
  readonly email: string
  readonly executor?: Pick<Db, "select">
}) {
  const db = executor ?? requireDb()
  const [row] = await db
    .select({ id: invitation.id })
    .from(invitation)
    .where(
      and(
        eq(invitation.organizationId, organizationId),
        sql`lower(${invitation.email}) = lower(${email})`,
        eq(invitation.status, "pending"),
        gt(invitation.expiresAt, new Date())
      )
    )
    .limit(1)
  return Boolean(row)
}

export async function createOrRefreshJoinRequest({
  organizationId,
  userId,
  message,
}: {
  readonly organizationId: string
  readonly userId: string
  readonly message?: string
}) {
  const db = requireDb()
  const existing = await findExistingJoinRequest({ organizationId, userId })
  const now = new Date()

  if (existing?.status === "pending" || existing?.status === "invited") {
    return { id: existing.id, status: existing.status }
  }

  if (existing) {
    await db
      .update(organizationJoinRequest)
      .set({
        message: message || null,
        status: "pending",
        createdAt: now,
        updatedAt: now,
        reviewedAt: null,
        reviewedBy: null,
      })
      .where(eq(organizationJoinRequest.id, existing.id))
    return { id: existing.id, status: "pending" as const }
  }

  const id = crypto.randomUUID()
  await db.insert(organizationJoinRequest).values({
    id,
    organizationId,
    userId,
    message: message || null,
    status: "pending",
  })
  return { id, status: "pending" as const }
}

export async function listOrganizationJoinRequestInbox(organizationId: string) {
  const db = requireDb()
  return db
    .select({
      id: organizationJoinRequest.id,
      name: user.name,
      email: user.email,
      image: user.image,
      message: organizationJoinRequest.message,
      createdAt: organizationJoinRequest.createdAt,
    })
    .from(organizationJoinRequest)
    .innerJoin(user, eq(user.id, organizationJoinRequest.userId))
    .where(
      and(
        eq(organizationJoinRequest.organizationId, organizationId),
        eq(organizationJoinRequest.status, "pending")
      )
    )
    .orderBy(asc(organizationJoinRequest.createdAt))
    .limit(100)
}

export async function readOrganizationJoinRequest({
  organizationId,
  requestId,
}: {
  readonly organizationId: string
  readonly requestId: string
}) {
  const db = requireDb()
  const [row] = await db
    .select({
      id: organizationJoinRequest.id,
      userId: user.id,
      email: user.email,
      status: organizationJoinRequest.status,
    })
    .from(organizationJoinRequest)
    .innerJoin(user, eq(user.id, organizationJoinRequest.userId))
    .where(
      and(
        eq(organizationJoinRequest.id, requestId),
        eq(organizationJoinRequest.organizationId, organizationId)
      )
    )
    .limit(1)
  return row ?? null
}

export async function markOrganizationJoinRequestReviewed({
  requestId,
  status,
  reviewerId,
}: {
  readonly requestId: string
  readonly status: "invited" | "declined" | "joined"
  readonly reviewerId: string
}) {
  const db = requireDb()
  await db
    .update(organizationJoinRequest)
    .set({
      status,
      reviewedAt: new Date(),
      reviewedBy: reviewerId,
      updatedAt: new Date(),
    })
    .where(eq(organizationJoinRequest.id, requestId))
}

export async function syncJoinRequestInvitationStatus(
  organizationId: string,
  userId: string,
  status: "joined" | "declined"
) {
  await requireDb()
    .update(organizationJoinRequest)
    .set({ status, updatedAt: new Date() })
    .where(
      and(
        eq(organizationJoinRequest.organizationId, organizationId),
        eq(organizationJoinRequest.userId, userId),
        eq(organizationJoinRequest.status, "invited")
      )
    )
}
