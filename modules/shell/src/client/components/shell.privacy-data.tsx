"use client"

import Shell from "@packages/ui/components/shell"
import { FileText } from "lucide-react"
import { useTranslations } from "next-intl"
import { accountHubDestinationDescription } from "../../utils/config/shell.account-hub.config"
import { accountSidebarNavGroups } from "../../utils/config/shell.account-nav.config"
import type { ShellTranslate } from "../../utils/config/shell.messages"
import { ShellAccountDestinationList } from "./shell.account-destination-list"
import {
  ShellAccountFrame,
  ShellAccountFrameSection,
} from "./shell.account-frame"

function PrivacyDataOverviewLinks() {
  const t = useTranslations("ui")
  const translate = t as unknown as ShellTranslate
  const category = accountSidebarNavGroups(translate)
    .flatMap((group) => group.items)
    .find((item) => item.href === "/account/privacy-data")
  const items =
    category?.subItems
      ?.filter((item) => item.href !== category.href)
      .map((item) => ({
        ...item,
        icon: item.icon ?? FileText,
        description: accountHubDestinationDescription(translate, item.href),
      })) ?? []
  return <ShellAccountDestinationList items={items} />
}

export function PrivacyDataPage() {
  const t = useTranslations("ui")

  return (
    <Shell.Section variant="dashboard">
      <ShellAccountFrame>
        <ShellAccountFrameSection
          activityTarget="account.privacy-data"
          description={t("managePrivacyConsentsExportAndAccountDeletion")}
          title={t("overview")}
        >
          <PrivacyDataOverviewLinks />
        </ShellAccountFrameSection>
      </ShellAccountFrame>
    </Shell.Section>
  )
}
