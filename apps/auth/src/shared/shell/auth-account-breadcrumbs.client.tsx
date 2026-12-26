"use client"

import { ShellBreadcrumbs } from "@features/shell"
import { accountBreadcrumbItems } from "@modules/shell"
import { useTranslations } from "next-intl"
import { usePathname } from "@/shared/i18n/auth.i18n"

export function AuthAccountBreadcrumbs() {
  const t = useTranslations("ui")
  return <ShellBreadcrumbs items={accountBreadcrumbItems(usePathname(), t)} />
}
