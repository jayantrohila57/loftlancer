"use client"

import { ShellSubHeader } from "@features/shell"
import { MailOpen } from "lucide-react"
import { useTranslations } from "next-intl"
import { usePathname } from "@/shared/i18n/studio.i18n"
import { StudioOnboardingJoinTabs } from "./studio-onboarding-join-tabs.client"

export function StudioOnboardingJoinHeader() {
  const t = useTranslations("ui")
  const finish = usePathname().endsWith("/finish")

  return (
    <ShellSubHeader
      description={t("onboardingWelcomeJoinDescription")}
      icon={MailOpen}
      title={t("onboardingWelcomeJoin")}
    >
      {!finish ? <StudioOnboardingJoinTabs /> : null}
    </ShellSubHeader>
  )
}
