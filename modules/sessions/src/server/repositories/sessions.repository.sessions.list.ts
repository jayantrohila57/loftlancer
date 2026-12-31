import { getDb } from "@packages/drizzle"
import { session } from "@packages/drizzle/schema"
import { and, eq, gt } from "drizzle-orm"

export async function listAccountSessions(userId: string) {
  const db = getDb()
  if (!db) return null
  return db
    .select({
      id: session.id,
      userId: session.userId,
      expiresAt: session.expiresAt,
      createdAt: session.createdAt,
      updatedAt: session.updatedAt,
      ipAddress: session.ipAddress,
      userAgent: session.userAgent,
    })
    .from(session)
    .where(and(eq(session.userId, userId), gt(session.expiresAt, new Date())))
}

/** Token stays in server-only revocation scope; never return it in the list projection. */
export async function findOwnedActiveSessionToken(
  userId: string,
  sessionId: string
) {
  const db = getDb()
  if (!db) return { kind: "unavailable" as const }
  const [row] = await db
    .select({ token: session.token })
    .from(session)
    .where(
      and(
        eq(session.id, sessionId),
        eq(session.userId, userId),
        gt(session.expiresAt, new Date())
      )
    )
    .limit(1)
  return row
    ? { kind: "found" as const, token: row.token }
    : { kind: "missing" as const }
}
