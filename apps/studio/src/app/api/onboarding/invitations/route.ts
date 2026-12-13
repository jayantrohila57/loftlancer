import { getAuth, getSessionCookie } from "@packages/better-auth"
import { getDb } from "@packages/drizzle"
import {
  invitation,
  organization,
  organizationProfile,
} from "@packages/drizzle/schema"
import { and, asc, count, eq, gt } from "drizzle-orm"
import { headers } from "next/headers"

export async function GET(request: Request) {
  const requestHeaders = await headers()
  const session = getSessionCookie(requestHeaders)
    ? await getAuth().api.getSession({ headers: requestHeaders })
    : null
  if (!session?.user?.email)
    return Response.json({ error: "Unauthorized" }, { status: 401 })
  const db = getDb()
  if (!db)
    return Response.json({ error: "Database unavailable" }, { status: 503 })
  const cursor = new URL(request.url).searchParams.get("cursor")
  const type = new URL(request.url).searchParams.get("type")
  const allowedTypes = ["freelancer", "studio", "agency", "company"] as const
  if (type && !allowedTypes.some((value) => value === type))
    return Response.json({ error: "Invalid type" }, { status: 400 })
  const selectedType = allowedTypes.find((value) => value === type)
  const baseConditions = and(
    eq(invitation.email, session.user.email),
    eq(invitation.status, "pending"),
    gt(invitation.expiresAt, new Date())
  )
  const conditions = and(
    baseConditions,
    selectedType ? eq(organizationProfile.type, selectedType) : undefined
  )
  const countRows = await db
    .select({ type: organizationProfile.type, total: count() })
    .from(invitation)
    .leftJoin(
      organizationProfile,
      eq(invitation.organizationId, organizationProfile.organizationId)
    )
    .where(baseConditions)
    .groupBy(organizationProfile.type)
  const counts = { all: 0, freelancer: 0, studio: 0, agency: 0, company: 0 }
  for (const row of countRows) {
    counts.all += row.total
    if (row.type) counts[row.type] = row.total
  }
  const [countRow] = await db
    .select({ total: count() })
    .from(invitation)
    .leftJoin(
      organizationProfile,
      eq(invitation.organizationId, organizationProfile.organizationId)
    )
    .where(conditions)
  const rows = await db
    .select({
      id: invitation.id,
      organizationName: organization.name,
      role: invitation.role,
      expiresAt: invitation.expiresAt,
      createdAt: invitation.createdAt,
      organizationType: organizationProfile.type,
      description: organizationProfile.description,
    })
    .from(invitation)
    .innerJoin(organization, eq(invitation.organizationId, organization.id))
    .leftJoin(
      organizationProfile,
      eq(invitation.organizationId, organizationProfile.organizationId)
    )
    .where(and(conditions, cursor ? gt(invitation.id, cursor) : undefined))
    .orderBy(asc(invitation.id))
    .limit(10)
  return Response.json(
    {
      total: countRow?.total ?? 0,
      counts,
      items: rows,
      nextCursor: rows.length === 10 ? rows.at(-1)?.id : null,
    },
    { headers: { "Cache-Control": "no-store" } }
  )
}
