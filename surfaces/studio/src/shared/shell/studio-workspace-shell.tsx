import { ShellBreadcrumbs, ShellLayout } from "@features/shell"
import { ShellProductSidebarBrand } from "@modules/shell"
import type { ReactNode } from "react"
import { getServerTranslations } from "@/shared/i18n/studio.i18n.server"
import { StudioAccountUserMenu } from "@/shared/shell/studio-account-user-menu.client"
import { HeaderLanguageSelector } from "@/shared/shell/studio-header-language-selector"
import { StudioShellCommandMenu } from "@/shared/shell/studio-shell-command-menu"
import { StudioSidebarNav } from "@/shared/shell/studio-sidebar-nav"
import type { LangLayoutProps } from "@/shared/types/studio.app.types"

export async function StudioWorkspaceShell({
  children,
  params,
  organization,
  area = "workspace",
}: {
  readonly organization: { slug: string; name: string; role: string }
  readonly area?: "workspace" | "settings"
  readonly children: ReactNode
  readonly params: LangLayoutProps["params"]
}) {
  const t = await getServerTranslations(params, "ui")
  return (
    <StudioShellCommandMenu
      groupLabel={t("studio")}
      organization={organization}
    >
      <ShellLayout
        brand={<ShellProductSidebarBrand />}
        breadcrumbs={
          <ShellBreadcrumbs
            labelsByHref={{
              [`/${organization.slug}`]: organization.name,
              [`/settings/${organization.slug}`]: organization.name,
            }}
          />
        }
        userMenu={<StudioAccountUserMenu />}
        languageSelector={<HeaderLanguageSelector />}
        navigation={
          <StudioSidebarNav organization={organization} area={area} />
        }
      >
        {children}
      </ShellLayout>
    </StudioShellCommandMenu>
  )
}
