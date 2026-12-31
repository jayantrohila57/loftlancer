"use client"

import {
  ShellSectionLayout,
  ShellSectionSubnav,
  ShellSubHeader,
} from "@features/shell"
import { ShellAccountPageIdentityProvider } from "@modules/shell"
import { Settings } from "lucide-react"
import { useTranslations } from "next-intl"
import type { ReactNode } from "react"
import { usePathname } from "@/shared/i18n/studio.i18n"
import { studioOrgRoleAccess } from "@/shared/org/studio-org-access"
import { studioSettingsNavigationItems } from "./studio-settings-nav"

export function StudioSettingsPageLayout({
  children,
  slug,
  role,
  billing = false,
}: {
  readonly children: ReactNode
  readonly slug: string
  readonly role: string
  readonly billing?: boolean
}) {
  const t = useTranslations("ui")
  const path = usePathname()
  const items = studioSettingsNavigationItems({
    slug,
    access: studioOrgRoleAccess(role),
    rolePending: false,
    t: t as (key: string) => string,
  })
  const active = items.find((item) => item.href === path)
  const title = active?.label ?? t(billing ? "billing" : "organizationSettings")
  const description =
    active?.description ??
    t(billing ? "billingOverviewDescription" : "organizationCategorySummary")
  const sectionItems = items.filter(
    (item) =>
      item.id !== "settings-workspace-home" &&
      (billing
        ? item.id === "settings-billing" || item.parentId === "settings-billing"
        : !item.parentId)
  )
  const tabs = sectionItems.map((item) => ({
    href: item.href,
    value: item.id,
    label: item.label,
  }))
  return (
    <ShellAccountPageIdentityProvider identity={{ title, description }}>
      <ShellSectionLayout
        header={
          <ShellSubHeader
            title={title}
            description={description}
            icon={active?.icon ?? Settings}
            headingLevel={1}
          >
            {tabs.length > 1 ? (
              <div className="md:hidden" data-settings-redundant-nav="true">
                <ShellSectionSubnav tabs={tabs} />
              </div>
            ) : null}
          </ShellSubHeader>
        }
      >
        {children}
      </ShellSectionLayout>
    </ShellAccountPageIdentityProvider>
  )
}
