import { readOrganizationSetupDraft } from "@modules/org/server"
import { ShellAccountFrame, ShellAccountFrameSection } from "@modules/shell"
import Shell from "@packages/ui/components/shell"
import { requireStudioOrganization } from "@/shared/auth/studio.session"
import { getServerTranslations } from "@/shared/i18n/studio.i18n.server"
import { StudioGeneralSettings } from "@/shared/org/studio-general-settings"
import { studioOrgRoleAccess } from "@/shared/org/studio-org-access"
import { StudioOrganizationProfile } from "@/shared/org/studio-organization-profile.client"
import { StudioUnauthorized } from "@/shared/shell/studio-unauthorized"
import type { OrgPageProps } from "@/shared/types/studio.app.types"
import {
  readAppApi,
  usesUnifiedAppApi,
} from "../../../../../../../../../auth/src/shared/api/app-read.server"

export default async function StudioOrgGeneralSettingsPage({
  params,
}: OrgPageProps) {
  const { lang, org } = await params
  const { organization } = await requireStudioOrganization(lang, org)
  if (!studioOrgRoleAccess(organization.role).canViewGeneral) {
    return <StudioUnauthorized params={params} />
  }
  const t = await getServerTranslations(params, "ui")
  const canEdit = studioOrgRoleAccess(organization.role).canEditGeneral
  const setup = canEdit
    ? usesUnifiedAppApi()
      ? await readAppApi<
          Awaited<ReturnType<typeof readOrganizationSetupDraft>>
        >("setup-draft", { organizationId: organization.id })
      : await readOrganizationSetupDraft(organization.id)
    : null
  return (
    <Shell.Section variant="dashboard">
      <ShellAccountFrame>
        <ShellAccountFrameSection
          description={t("organizationSummary")}
          title={t("general")}
        >
          <StudioGeneralSettings
            key={organization.id}
            currentSlug={org}
            initialName={organization.name}
            initialLogo={organization.logo}
            organizationId={organization.id}
            canEdit={canEdit}
          />
        </ShellAccountFrameSection>
        {canEdit && setup ? (
          <ShellAccountFrameSection
            title={t("organizationProfileDetails")}
            description={t("organizationProfileDetailsDescription")}
          >
            <StudioOrganizationProfile
              key={organization.id}
              initialSetup={setup}
              organizationSlug={org}
              organizationId={organization.id}
            />
          </ShellAccountFrameSection>
        ) : null}
        {canEdit && !setup ? (
          <ShellAccountFrameSection
            title={t("organizationProfileDetails")}
            description={t("organizationSetupLoadError")}
          >
            <p role="alert" className="text-sm text-destructive">
              {t("organizationSetupLoadError")}
            </p>
          </ShellAccountFrameSection>
        ) : null}
      </ShellAccountFrame>
    </Shell.Section>
  )
}
