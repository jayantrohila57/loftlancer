import { readActiveOrganizationId } from "@modules/org"
import { getDb } from "@packages/drizzle"
import { studioJoinOnboarding } from "@packages/drizzle/schema"
import { eq } from "drizzle-orm"
import { listStudioOrganizationsForSession } from "@/shared/auth/studio.session"
import {
  loadStudioOnboardingView,
  studioOnboardingResumePath,
} from "@/shared/onboarding/studio-onboarding.state.server"
import { redirectStudio } from "@/shared/org/studio-org.redirect"
import {
  pickStudioLandingSlug,
  readLastStudioOrgSlug,
} from "@/shared/org/studio-org.server"
import type { LangPageProps } from "@/shared/types/studio.app.types"

export default async function StudioHomePage({ params }: LangPageProps) {
  const { lang } = await params
  const { session, organizations } =
    await listStudioOrganizationsForSession(lang)
  const lastSlug = await readLastStudioOrgSlug()
  const slug = pickStudioLandingSlug(organizations, {
    lastSlug,
    activeOrganizationId: readActiveOrganizationId(session),
  })
  if (!slug) {
    redirectStudio(lang, "/onboarding")
  }
  const db = getDb()
  if (!db) throw new Error("Database unavailable")
  const [join] = await db
    .select({ finishedAt: studioJoinOnboarding.finishedAt })
    .from(studioJoinOnboarding)
    .where(eq(studioJoinOnboarding.userId, session.user.id))
    .limit(1)
  if (join?.finishedAt) redirectStudio(lang, `/${slug}`)
  const view = await loadStudioOnboardingView(session.user.id, organizations)
  if (!view.finished) {
    redirectStudio(lang, studioOnboardingResumePath(view))
  }
  redirectStudio(lang, `/${slug}`)
}
