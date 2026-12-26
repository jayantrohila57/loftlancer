import { isOrganizationOwnerRole } from "@modules/org"
import { ShellAccountFrame, ShellAccountFrameSection } from "@modules/shell"
import Shell from "@packages/ui/components/shell"
import { requireStudioOrganization } from "@/shared/auth/studio.session"
import { getServerTranslations } from "@/shared/i18n/studio.i18n.server"
import { StudioDangerZone } from "@/shared/org/studio-danger-zone"
import { studioOrgRoleAccess } from "@/shared/org/studio-org-access"
import { StudioUnauthorized } from "@/shared/shell/studio-unauthorized"
import type { OrgPageProps } from "@/shared/types/studio.app.types"

export default async function StudioOrgDangerPage({ params }: OrgPageProps) {
  const { lang, org } = await params
  const { organization } = await requireStudioOrganization(lang, org)
  if (!studioOrgRoleAccess(organization.role).canAccessDanger) {
    return <StudioUnauthorized params={params} />
  }
  const t = await getServerTranslations(params, "ui")
  return (
    <Shell.Section variant="dashboard">
      <ShellAccountFrame>
        <ShellAccountFrameSection
          description={t(
            isOrganizationOwnerRole(organization.role)
              ? "dangerZoneDescription"
              : "organizationMemberAccessDescription"
          )}
          title={t(
            isOrganizationOwnerRole(organization.role)
              ? "dangerZone"
              : "organizationMemberAccess"
          )}
        >
          <StudioDangerZone
            isOwner={isOrganizationOwnerRole(organization.role)}
            organizationId={organization.id}
            organizationSlug={organization.slug}
          />
        </ShellAccountFrameSection>
      </ShellAccountFrame>
    </Shell.Section>
  )
}
