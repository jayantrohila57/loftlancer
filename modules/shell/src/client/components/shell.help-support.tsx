"use client"

import { brandLinks } from "@packages/brand"
import Shell from "@packages/ui/components/shell"
import { CircleHelp, FileText, Mail } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { accountHubDestinationDescription } from "../../utils/config/shell.account-hub.config"
import { accountSectionTabs } from "../../utils/config/shell.account-section-tabs.client"
import type { ShellTranslate } from "../../utils/config/shell.messages"
import { ShellAccountDestinationList } from "./shell.account-destination-list"
import {
  ShellAccountFrame,
  ShellAccountFrameSection,
} from "./shell.account-frame"

function HelpSupportOverviewLinks() {
  const t = useTranslations("ui")
  const translate = t as unknown as ShellTranslate
  const locale = useLocale()
  const tabs = accountSectionTabs(translate).helpSupport.filter(
    (tab) => tab.value !== "overview"
  )
  return (
    <ShellAccountDestinationList
      items={[
        {
          href: `${brandLinks.website}/${locale}/help`,
          label: t("helpCenter"),
          description: translate("helpCenterDescription"),
          external: true,
          icon: CircleHelp,
        },
        {
          href: `${brandLinks.website}/${locale}/contact`,
          label: t("publicContactPage"),
          external: true,
          icon: Mail,
        },
        ...tabs.map((tab) => ({
          ...tab,
          icon: FileText,
          description: accountHubDestinationDescription(translate, tab.href),
        })),
      ]}
    />
  )
}

export function HelpSupportPage() {
  const t = useTranslations("ui")
  const translate = t as unknown as ShellTranslate

  return (
    <Shell.Section variant="dashboard">
      <ShellAccountFrame>
        <ShellAccountFrameSection
          activityTarget="account.help-support"
          description={translate("helpSupportOverviewDescription")}
          title={t("overview")}
        >
          <HelpSupportOverviewLinks />
        </ShellAccountFrameSection>
      </ShellAccountFrame>
    </Shell.Section>
  )
}
