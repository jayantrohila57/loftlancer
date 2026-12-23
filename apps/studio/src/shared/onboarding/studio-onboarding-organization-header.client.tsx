"use client"

import { Building2 } from "lucide-react"
import { useTranslations } from "next-intl"

export function StudioOnboardingOrganizationHeader() {
  const t = useTranslations("ui")
  return (
    <header className="shrink-0 border-b border-border px-5 pt-5 sm:px-6 md:pt-6">
      <div className="mb-4 flex items-start gap-3">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-border bg-background">
          <Building2 aria-hidden className="size-5" />
        </div>
        <div className="space-y-1">
          <h1 className="text-lg font-semibold text-foreground">
            {t("onboardingOrganizationStep")}
          </h1>
          <p className="text-sm text-muted-foreground">
            {t("onboardingCreateDescription")}
          </p>
        </div>
      </div>
    </header>
  )
}
