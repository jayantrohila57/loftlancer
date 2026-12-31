"use client"

import { SiteMarketingHeaderActions } from "@features/shell"
import { HeaderLanguageSelector } from "@/shared/shell/studio-header-language-selector"
import { StudioAccountUserMenu } from "./studio-account-user-menu.client"

export function StudioOnboardingHeaderActions() {
  return (
    <SiteMarketingHeaderActions
      languageSelector={<HeaderLanguageSelector />}
      userMenu={<StudioAccountUserMenu />}
    />
  )
}
