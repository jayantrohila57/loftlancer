"use client"

import type { ShellNavigationBindings } from "@features/shell"
import { ShellNavigationProvider, ShellSettingsDialog } from "@features/shell"
import type { ShellTranslate } from "@modules/shell"
import { accountSidebarNavGroups } from "@modules/shell"
import { useTranslations } from "next-intl"
import type { ComponentProps, ReactNode } from "react"
import { Link, usePathname, useRouter } from "@/shared/i18n/studio.i18n"
import { useStudioSettingsOverlayClose } from "./studio-settings-overlay-root.client"

const prefix = "/settings/_account"
function personalHref(href: string) {
  if (
    href === "/account" ||
    href.startsWith("/account/") ||
    href.startsWith("/account?") ||
    href.startsWith("/account#")
  )
    return `${prefix}${href.slice("/account".length)}`
  return href
}
function AccountLink({
  href,
  replace,
  ...props
}: ComponentProps<ShellNavigationBindings["Link"]>) {
  return <Link href={personalHref(href)} replace={replace ?? true} {...props} />
}
function usePersonalPathname() {
  const path = usePathname()
  return path === prefix || path.startsWith(`${prefix}/`)
    ? `/account${path.slice(prefix.length)}`
    : "/account"
}
function usePersonalRouter() {
  const router = useRouter()
  return {
    refresh: () => router.refresh(),
    replace: (href: string) => router.replace(personalHref(href)),
  }
}
export function StudioPersonalSettingsDialog({
  children,
  intercepted,
}: {
  readonly children: ReactNode
  readonly intercepted: boolean
}) {
  const t = useTranslations("ui")
  const router = useRouter()
  const close = useStudioSettingsOverlayClose()
  return (
    <ShellNavigationProvider
      Link={AccountLink}
      usePathname={usePersonalPathname}
      useRouter={usePersonalRouter}
    >
      <ShellSettingsDialog
        groups={accountSidebarNavGroups(t as unknown as ShellTranslate)}
        title={t("account")}
        description={t("browseAccountAreasAndOpenAPage")}
        replaceNavigation={intercepted}
        onClose={() =>
          intercepted && close
            ? close("/organizations")
            : router.replace("/organizations")
        }
      >
        {children}
      </ShellSettingsDialog>
    </ShellNavigationProvider>
  )
}
