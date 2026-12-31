"use client"

import { buildLocaleAppUrl } from "@features/i18n/locale-path"
import { ShellSettingsDialog } from "@features/shell"
import type { ShellTranslate } from "@modules/shell"
import { accountSidebarNavGroups } from "@modules/shell"
import { clientEnv } from "@packages/t3-env/client"
import { useLocale, useTranslations } from "next-intl"
import type { ReactNode } from "react"

export function AuthAccountSettingsDialog({
  children,
}: {
  readonly children: ReactNode
}) {
  const t = useTranslations("ui")
  const locale = useLocale()
  return (
    <ShellSettingsDialog
      groups={accountSidebarNavGroups(t as unknown as ShellTranslate)}
      title={t("account")}
      description={t("browseAccountAreasAndOpenAPage")}
      onClose={() => {
        const base =
          clientEnv.NEXT_PUBLIC_STUDIO_APP_URL?.replace(/\/$/, "") ??
          `${window.location.origin}/studio`
        window.location.assign(
          buildLocaleAppUrl(base, locale, "/organizations")
        )
      }}
    >
      {children}
    </ShellSettingsDialog>
  )
}
