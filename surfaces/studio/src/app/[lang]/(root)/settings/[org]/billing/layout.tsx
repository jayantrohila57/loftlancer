import { requireStudioOrganization } from "@/shared/auth/studio.session"
import { studioOrgRoleAccess } from "@/shared/org/studio-org-access"
import { StudioSettingsPageLayout } from "@/shared/shell/studio-settings-page-layout.client"
import { StudioUnauthorized } from "@/shared/shell/studio-unauthorized"
import type { OrgLayoutProps } from "@/shared/types/studio.app.types"

export default async function StudioOrgBillingLayout({
  children,
  params,
}: OrgLayoutProps) {
  const { lang, org } = await params
  const { organization } = await requireStudioOrganization(lang, org)
  if (!studioOrgRoleAccess(organization.role).canViewBilling)
    return <StudioUnauthorized params={params} />
  return (
    <StudioSettingsPageLayout
      billing
      slug={organization.slug}
      role={organization.role}
    >
      {children}
    </StudioSettingsPageLayout>
  )
}
