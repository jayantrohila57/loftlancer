"use client"

import type { AccountSectionKey } from "@modules/shell"
import {
  accountHubDestinationDescription,
  accountSectionTabs,
  resolveAccountSectionTabValue,
} from "@modules/shell"
import { useTranslations } from "next-intl"
import { usePathname } from "@/shared/i18n/auth.i18n"

export function AuthAccountSectionText({
  section,
  fallback,
  kind = "title",
}: {
  readonly section: AccountSectionKey
  readonly fallback: string
  readonly kind?: "title" | "description"
}) {
  const t = useTranslations("ui")
  const pathname = usePathname()
  const tabs = accountSectionTabs(t)[section]
  const value = resolveAccountSectionTabValue(pathname, tabs)
  const active = tabs.find((tab) => tab.value === value)
  return tabs.length > 1 && active && active.value !== "overview"
    ? kind === "title"
      ? active.label
      : accountHubDestinationDescription(t, active.href)
    : fallback
}
