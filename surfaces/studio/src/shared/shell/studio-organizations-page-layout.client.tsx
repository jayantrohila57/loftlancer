"use client"
import {
  OrgCreateSheetAction,
  OrgCreateSheetProvider,
} from "@modules/org/account-screens"
import { Building2, Mail, Plus } from "lucide-react"
import { useTranslations } from "next-intl"
import type { ReactNode } from "react"
import { usePathname } from "@/shared/i18n/studio.i18n"
import { StudioOrgSectionLayout } from "./studio-org-section-layout"
import { studioOrganizationsSectionTabs } from "./studio-org-section-tabs"

export function StudioOrganizationsPageLayout({
  children,
}: {
  readonly children: ReactNode
}) {
  const t = useTranslations("ui")
  const path = usePathname()
  const create = path === "/organizations/new"
  const invitations = path === "/organizations/invitations"
  return (
    <OrgCreateSheetProvider>
      <StudioOrgSectionLayout
        action={create ? null : <OrgCreateSheetAction />}
        title={t(
          create
            ? "createOrganization"
            : invitations
              ? "organizationInvitations"
              : "organizations"
        )}
        description={t(
          create
            ? "organizationCreateDescription"
            : invitations
              ? "organizationInvitationsSummary"
              : "organizationsDashboardDescription"
        )}
        icon={create ? Plus : invitations ? Mail : Building2}
        tabs={studioOrganizationsSectionTabs(t)}
        mobileTabsOnly
        headingLevel={1}
      >
        {children}
      </StudioOrgSectionLayout>
    </OrgCreateSheetProvider>
  )
}
