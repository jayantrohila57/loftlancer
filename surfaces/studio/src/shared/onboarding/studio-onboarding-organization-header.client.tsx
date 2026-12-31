"use client"

import { Building2 } from "lucide-react"
import { useTranslations } from "next-intl"
import { StudioOnboardingContentHeader } from "./studio-onboarding-content-header"

export function StudioOnboardingOrganizationHeader() {
  const t = useTranslations("ui")
  return (
    <StudioOnboardingContentHeader
      title={t("onboardingOrganizationStep")}
      description={t("onboardingCreateDescription")}
      icon={Building2}
    />
  )
}
