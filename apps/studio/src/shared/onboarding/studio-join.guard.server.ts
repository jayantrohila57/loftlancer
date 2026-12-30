import "server-only"

import { getDb } from "@packages/drizzle"
import { studioJoinOnboarding } from "@packages/drizzle/schema"
import { eq } from "drizzle-orm"
import { requireStudioAccess } from "@/shared/auth/studio.session"
import { redirectStudio } from "@/shared/org/studio-org.redirect"
import { listStudioUserOrganizations } from "@/shared/org/studio-org.server"
import {
  readAppApi,
  usesUnifiedAppApi,
} from "../../../../auth/src/shared/api/app-read.server"

export async function requireStudioJoinOnboarding(
  lang: string,
  returnPath: string
) {
  const session = await requireStudioAccess(lang, {
    returnPath: `/${lang}${returnPath}`,
  })
  const progress = usesUnifiedAppApi()
    ? (
        await readAppApi<{
          join: {
            finishedAt: Date | null
            organizationId: string | null
          } | null
        }>("onboarding")
      ).join
    : await readLegacyJoinProgress(session.user.id)
  const organizations = await listStudioUserOrganizations(session.user.id)
  const selected = organizations.find(
    (item) => item.id === progress?.organizationId
  )
  if (progress?.finishedAt && selected)
    redirectStudio(lang, `/${selected.slug}`)
  return { session, organizations }
}

async function readLegacyJoinProgress(userId: string) {
  const db = getDb()
  if (!db) throw new Error("Database unavailable")
  const [progress] = await db
    .select({
      finishedAt: studioJoinOnboarding.finishedAt,
      organizationId: studioJoinOnboarding.organizationId,
    })
    .from(studioJoinOnboarding)
    .where(eq(studioJoinOnboarding.userId, userId))
    .limit(1)
  return progress ?? null
}
