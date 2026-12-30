import { requireStudioOrganization } from "@/shared/auth/studio.session"
import { studioSettingsPath } from "@/shared/org/studio-org.paths"
import { redirectStudio } from "@/shared/org/studio-org.redirect"
import { studioOrgRoleAccess } from "@/shared/org/studio-org-access"
import type { OrgPageProps } from "@/shared/types/studio.app.types"

export default async function StudioSettingsOrgIndexPage({
  params,
}: OrgPageProps) {
  const { lang, org } = await params
  const { organization } = await requireStudioOrganization(lang, org)
  const access = studioOrgRoleAccess(organization.role)
  redirectStudio(
    lang,
    studioSettingsPath(org, access.canViewGeneral ? "/general" : "/roles")
  )
}
