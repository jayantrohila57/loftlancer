"use client"

import {
  createNavigationRegistry,
  toShellSidebarNavGroups,
} from "@features/navigation"
import { ShellSettingsDialog } from "@features/shell"
import { useTranslations } from "next-intl"
import type { ReactNode } from "react"
import { usePathname, useRouter } from "@/shared/i18n/studio.i18n"
import {
  studioOrgPath,
  studioSettingsSuffixFromPathname,
} from "@/shared/org/studio-org.paths"
import { studioOrgRoleAccess } from "@/shared/org/studio-org-access"
import { studioSettingsNavigationItems } from "./studio-settings-nav"
import { useStudioSettingsOverlayClose } from "./studio-settings-overlay-root.client"

export function StudioOrganizationSettingsDialog({
  children,
  organization,
  intercepted = false,
}: {
  readonly children: ReactNode
  readonly intercepted?: boolean
  readonly organization: {
    readonly slug: string
    readonly name: string
    readonly role: string
  }
}) {
  const t = useTranslations("ui")
  const path = usePathname()
  const router = useRouter()
  const closeOverlay = useStudioSettingsOverlayClose()
  const suffix = studioSettingsSuffixFromPathname(path, organization.slug)
  // Provider checkout returns retain their dedicated route; all ordinary sections stay integrated.
  if (suffix.startsWith("/billing/checkout/")) return children
  const items = studioSettingsNavigationItems({
    slug: organization.slug,
    access: studioOrgRoleAccess(organization.role),
    rolePending: false,
    t: t as (key: string) => string,
  })
    .filter((item) => item.id !== "settings-workspace-home")
    .map((item) =>
      item.id === "settings-billing" || item.parentId === "settings-billing"
        ? {
            ...item,
            groupId: "settings-billing-dialog",
            groupLabel: t("billing"),
          }
        : item
    )
  const registry = createNavigationRegistry({ items })
  return (
    <ShellSettingsDialog
      groups={toShellSidebarNavGroups(registry)}
      title={t("organizationSettings")}
      description={`${organization.name} · ${t("organizationCategorySummary")}`}
      replaceNavigation={intercepted}
      onClose={() => {
        const fallback = studioOrgPath(organization.slug)
        if (intercepted && closeOverlay) closeOverlay(fallback)
        else router.replace(fallback)
      }}
    >
      {children}
    </ShellSettingsDialog>
  )
}
