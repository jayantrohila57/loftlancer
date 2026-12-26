"use client"

import { ShellSectionSubnav } from "@features/shell"
import { useTranslations } from "next-intl"
import { accountSectionTabs } from "../../utils/config/shell.account-section-tabs.client"
import type { ShellTranslate } from "../../utils/config/shell.messages"
import { resolveAccountSectionTabValue } from "../../utils/shell.account-nav.utils"
import type { AccountSectionKey } from "../../utils/types/shell.account-section.types"

export function AccountSectionSubnav({
  section,
}: {
  readonly section: AccountSectionKey
}) {
  const t = useTranslations("ui")
  const translate = t as unknown as ShellTranslate
  const tabs = accountSectionTabs(translate)[section]
  if (tabs.length <= 1) return null
  return (
    <ShellSectionSubnav
      resolveTabValue={resolveAccountSectionTabValue}
      tabs={tabs}
    />
  )
}
