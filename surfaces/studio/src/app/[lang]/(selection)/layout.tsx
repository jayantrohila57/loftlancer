import { ShellLayout } from "@features/shell"
import { ShellProductSidebarBrand } from "@modules/shell"
import type { ReactNode } from "react"
import { getServerTranslations } from "@/shared/i18n/studio.i18n.server"
import { StudioAccountUserMenu } from "@/shared/shell/studio-account-user-menu.client"
import { HeaderLanguageSelector } from "@/shared/shell/studio-header-language-selector"
import { StudioShellCommandMenu } from "@/shared/shell/studio-shell-command-menu"
import { StudioSidebarNav } from "@/shared/shell/studio-sidebar-nav"
import type { LangLayoutProps } from "@/shared/types/studio.app.types"

export default async function StudioSelectionLayout({
  children,
  params,
}: {
  readonly children: ReactNode
  readonly params: LangLayoutProps["params"]
}) {
  const t = await getServerTranslations(params, "ui")
  return (
    <StudioShellCommandMenu groupLabel={t("organizations")}>
      <ShellLayout
        brand={<ShellProductSidebarBrand />}
        navigation={<StudioSidebarNav area="organizations" />}
        languageSelector={<HeaderLanguageSelector />}
        userMenu={<StudioAccountUserMenu />}
      >
        {children}
      </ShellLayout>
    </StudioShellCommandMenu>
  )
}
