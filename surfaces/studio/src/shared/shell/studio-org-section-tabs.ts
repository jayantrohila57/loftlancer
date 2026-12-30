import type { ShellSectionTabItem } from "@features/shell"
import { studioOrgPath } from "@/shared/org/studio-org.paths"
import type { StudioOrgAccess } from "@/shared/org/studio-org-access"
import { studioSettingsNavigationItems } from "./studio-settings-nav"

type Translate = (key: string) => string

export function studioOrganizationsSectionTabs(
  t: Translate
): readonly ShellSectionTabItem[] {
  return [
    {
      href: "/organizations",
      label: t("organizations"),
      value: "organizations",
    },
    {
      href: "/organizations/new",
      label: t("createOrganization"),
      value: "new",
    },
    {
      href: "/organizations/invitations",
      label: t("organizationInvitations"),
      value: "invitations",
    },
  ]
}

export function studioBillingSectionTabs(
  org: string,
  t: Translate,
  access?: StudioOrgAccess
): readonly ShellSectionTabItem[] {
  return studioSettingsNavigationItems({
    slug: org,
    t,
    access: access ?? null,
    rolePending: false,
  })
    .filter(
      (item) =>
        item.id === "settings-billing" || item.parentId === "settings-billing"
    )
    .map((item) => ({ href: item.href, label: item.label, value: item.id }))
}

export function studioUsageSectionTabs(
  org: string,
  t: Translate
): readonly ShellSectionTabItem[] {
  return [
    {
      href: studioOrgPath(org, "/usage"),
      label: t("overview"),
      value: "overview",
    },
    {
      href: studioOrgPath(org, "/usage/ai"),
      label: t("aiUsage"),
      value: "ai",
    },
    {
      href: studioOrgPath(org, "/usage/storage"),
      label: t("storage"),
      value: "storage",
    },
  ]
}

export function studioSettingsSectionTabs(
  org: string,
  t: Translate,
  access?: StudioOrgAccess
): readonly ShellSectionTabItem[] {
  return studioSettingsNavigationItems({
    slug: org,
    t,
    access: access ?? null,
    rolePending: false,
  })
    .filter((item) => !item.parentId && item.id !== "settings-workspace-home")
    .map((item) => ({ href: item.href, label: item.label, value: item.id }))
}

export function studioAiUsageSectionTabs(
  org: string,
  t: Translate
): readonly ShellSectionTabItem[] {
  return [
    {
      href: studioOrgPath(org, "/usage/ai"),
      label: t("overview"),
      value: "overview",
    },
    {
      href: studioOrgPath(org, "/usage/ai/model-usage"),
      label: t("modelUsage"),
      value: "model-usage",
    },
    {
      href: studioOrgPath(org, "/usage/ai/usage-history"),
      label: t("usageHistory"),
      value: "usage-history",
    },
    {
      href: studioOrgPath(org, "/usage/ai/limits-alerts"),
      label: t("limitsAndAlerts"),
      value: "limits-alerts",
    },
  ]
}

export function studioStorageSectionTabs(
  org: string,
  t: Translate
): readonly ShellSectionTabItem[] {
  return [
    {
      href: studioOrgPath(org, "/usage/storage"),
      label: t("overview"),
      value: "overview",
    },
    {
      href: studioOrgPath(org, "/usage/storage/files"),
      label: t("files"),
      value: "files",
    },
    {
      href: studioOrgPath(org, "/usage/storage/storage-activity"),
      label: t("storageActivity"),
      value: "storage-activity",
    },
    {
      href: studioOrgPath(org, "/usage/storage/trash"),
      label: t("trash"),
      value: "trash",
    },
  ]
}
