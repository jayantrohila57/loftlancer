import { ShellAccountFrame, ShellAccountFrameSection } from "@modules/shell"
import Shell from "@packages/ui/components/shell"
import { requireStudioOrganization } from "@/shared/auth/studio.session"
import { getServerTranslations } from "@/shared/i18n/studio.i18n.server"
import { StudioMembers } from "@/shared/org/studio-members.client"
import { studioOrgRoleAccess } from "@/shared/org/studio-org-access"
import { StudioUnauthorized } from "@/shared/shell/studio-unauthorized"
import type { OrgPageProps } from "@/shared/types/studio.app.types"

export default async function StudioOrgMembersPage({ params }: OrgPageProps) {
  const { lang, org } = await params
  const { organization, session } = await requireStudioOrganization(lang, org)
  if (!studioOrgRoleAccess(organization.role).canManageMembers) {
    return <StudioUnauthorized params={params} />
  }
  const t = await getServerTranslations(params, "ui")
  return (
    <Shell.Section variant="dashboard">
      <ShellAccountFrame>
        <ShellAccountFrameSection
          description={t("organizationMembersSummary")}
          title={t("organizationMembers")}
        >
          <StudioMembers
            key={organization.id}
            organizationId={organization.id}
            organizationSlug={organization.slug}
            role={organization.role}
            actorUserId={session.user.id}
          />
        </ShellAccountFrameSection>
      </ShellAccountFrame>
    </Shell.Section>
  )
}
