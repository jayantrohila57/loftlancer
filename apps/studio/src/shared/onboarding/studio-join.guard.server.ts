import "server-only"

import { getDb } from "@packages/drizzle"
import { studioJoinOnboarding } from "@packages/drizzle/schema"
import { eq } from "drizzle-orm"
import { requireStudioAccess } from "@/shared/auth/studio.session"
import { redirectStudio } from "@/shared/org/studio-org.redirect"
import { listStudioUserOrganizations } from "@/shared/org/studio-org.server"

export async function requireStudioJoinOnboarding(
  lang: string,
  returnPath: string
) {
  const session = await requireStudioAccess(lang, {
    returnPath: `/${lang}${returnPath}`,
  })
  const db = getDb()
  if (!db) throw new Error("Database unavailable")
  const [progress] = await db
    .select({
      finishedAt: studioJoinOnboarding.finishedAt,
      organizationId: studioJoinOnboarding.organizationId,
    })
    .from(studioJoinOnboarding)
    .where(eq(studioJoinOnboarding.userId, session.user.id))
    .limit(1)
  const organizations = await listStudioUserOrganizations(session.user.id)
  const selected = organizations.find(
    (item) => item.id === progress?.organizationId
  )
  if (progress?.finishedAt && selected)
    redirectStudio(lang, `/${selected.slug}`)
  return { session, organizations }
}
