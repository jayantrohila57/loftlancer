"use client"

import { useShellNavigation } from "@features/shell"
import type { AccountSectionKey } from "@modules/shell"
import {
  accountHubDestinationDescription,
  accountSectionTabs,
  resolveAccountSectionTabValue,
  ShellAccountPageIdentityProvider,
  useShellAccountPageIdentity,
} from "@modules/shell"
import { useTranslations } from "next-intl"
import type { ReactNode } from "react"

export function AuthAccountSectionIdentity({
  section,
  title,
  description,
  children,
}: {
  readonly section: AccountSectionKey
  readonly title: string
  readonly description: string
  readonly children: ReactNode
}) {
  const t = useTranslations("ui")
  const { usePathname } = useShellNavigation()
  const pathname = usePathname()
  const tabs = accountSectionTabs(t)[section]
  const value = resolveAccountSectionTabValue(pathname, tabs)
  const active = tabs.find((tab) => tab.value === value)
  const identity =
    tabs.length > 1 && active && active.value !== "overview"
      ? {
          title: active.label,
          description: accountHubDestinationDescription(t, active.href),
        }
      : { title, description }
  return (
    <ShellAccountPageIdentityProvider identity={identity}>
      {children}
    </ShellAccountPageIdentityProvider>
  )
}

export function AuthAccountSectionText({
  kind = "title",
}: {
  readonly kind?: "title" | "description"
}) {
  return useShellAccountPageIdentity()?.[kind] ?? null
}
