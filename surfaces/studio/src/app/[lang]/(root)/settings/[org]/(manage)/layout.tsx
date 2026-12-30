import { requireStudioOrganization } from "@/shared/auth/studio.session"
import { StudioSettingsPageLayout } from "@/shared/shell/studio-settings-page-layout.client"
import type { OrgLayoutProps } from "@/shared/types/studio.app.types"

export default async function StudioOrgManageSettingsLayout({
  children,
  params,
}: OrgLayoutProps) {
  const { lang, org } = await params
  const { organization } = await requireStudioOrganization(lang, org)
  return (
    <StudioSettingsPageLayout slug={organization.slug} role={organization.role}>
      {children}
    </StudioSettingsPageLayout>
  )
}
