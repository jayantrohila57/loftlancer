import { getDb } from "@packages/drizzle"
import {
  member,
  organization,
  organizationProfile,
  studioOnboardingProgress,
} from "@packages/drizzle/schema"
import { Spinner } from "@packages/ui/components/spinner"
import { and, eq } from "drizzle-orm"
import { Suspense } from "react"
import { requireStudioAccess } from "@/shared/auth/studio.session"
import { StudioOnboardingMinimalOrganization } from "@/shared/onboarding/studio-onboarding-minimal-organization.client"
import { StudioOnboardingOrganizationCreated } from "@/shared/onboarding/studio-onboarding-organization-created.client"
import type { LangPageProps } from "@/shared/types/studio.app.types"
import {
  readAppApi,
  usesUnifiedAppApi,
} from "../../../../../../../../auth/src/shared/api/app-read.server"

async function OrganizationPageContent({ params }: LangPageProps) {
  const { lang } = await params
  const session = await requireStudioAccess(lang, {
    returnPath: `/${lang}/onboarding/organization`,
  })
  if (usesUnifiedAppApi()) {
    const created = await readAppApi<
      | React.ComponentProps<
          typeof StudioOnboardingOrganizationCreated
        >["organization"]
      | null
    >("created-organization")
    return created ? (
      <StudioOnboardingOrganizationCreated organization={created} />
    ) : (
      <StudioOnboardingMinimalOrganization />
    )
  }
  const db = getDb()
  if (!db) throw new Error("Database unavailable")
  const [progress] = await db
    .select()
    .from(studioOnboardingProgress)
    .where(eq(studioOnboardingProgress.userId, session.user.id))
    .limit(1)
  const activeId =
    "activeOrganizationId" in session.session
      ? session.session.activeOrganizationId
      : null
  if (
    progress?.completedSteps.includes("organization") &&
    typeof activeId === "string"
  ) {
    const [created] = await db
      .select({
        name: organization.name,
        slug: organization.slug,
        type: organizationProfile.type,
        description: organizationProfile.description,
      })
      .from(organization)
      .innerJoin(
        member,
        and(
          eq(member.organizationId, organization.id),
          eq(member.userId, session.user.id),
          eq(member.role, "owner")
        )
      )
      .leftJoin(
        organizationProfile,
        eq(organizationProfile.organizationId, organization.id)
      )
      .where(eq(organization.id, activeId))
      .limit(1)
    if (created)
      return <StudioOnboardingOrganizationCreated organization={created} />
  }
  return <StudioOnboardingMinimalOrganization />
}

export default function OrganizationPage(props: LangPageProps) {
  return (
    <Suspense
      fallback={
        <div className="flex flex-1 items-center justify-center">
          <Spinner />
        </div>
      }
    >
      <OrganizationPageContent {...props} />
    </Suspense>
  )
}
