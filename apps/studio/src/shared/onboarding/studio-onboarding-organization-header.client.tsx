"use client"

import { Tabs, TabsList, TabsTab } from "@packages/ui/components/tabs"
import { Building2 } from "lucide-react"
import { useTranslations } from "next-intl"
import { Link, usePathname } from "@/shared/i18n/studio.i18n"

export function StudioOnboardingOrganizationHeader() {
  const t = useTranslations("ui")
  const pathname = usePathname()
  const active = pathname === "/onboarding/invites" ? "invites" : "organization"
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
      <Tabs className="w-fit" value={active}>
        <TabsList variant="underline">
          <TabsTab
            nativeButton={false}
            render={<Link href="/onboarding/organization" />}
            value="organization"
          >
            {t("createOrganization")}
          </TabsTab>
          <TabsTab
            nativeButton={false}
            render={<Link href="/onboarding/invites" />}
            value="invites"
          >
            {t("organizationInvitations")}
          </TabsTab>
        </TabsList>
      </Tabs>
    </header>
  )
}
