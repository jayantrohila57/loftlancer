import { ShellLayout } from "@features/shell"
import { ActivityDestinationHighlight } from "@modules/activity/client"
import { AccountUserMenuLoader, ShellProductSidebarBrand } from "@modules/shell"
import { Suspense } from "react"
import { AuthAccountSessionGate } from "@/shared/auth/auth-account-session-gate"
import { AuthAccountFormatProvider } from "@/shared/i18n/auth.account-format-provider.client"
import { AuthAccountBreadcrumbs } from "@/shared/shell/auth-account-breadcrumbs.client"
import { AuthAccountSessionFallback } from "@/shared/shell/auth-account-session-fallback"
import { AuthAccountSettingsDialog } from "@/shared/shell/auth-account-settings-dialog.client"
import { AuthAccountSidebarNav } from "@/shared/shell/auth-account-sidebar-nav"
import { HeaderLanguageSelector } from "@/shared/shell/auth-header-language-selector"
import { AuthShellCommandMenu } from "@/shared/shell/auth-shell-command-menu"
import type { LangLayoutProps } from "@/shared/types/auth.app.types"

export const instant = false

export default function AuthAccountLayout({
  children,
  params,
}: LangLayoutProps) {
  return (
    <AuthAccountFormatProvider>
      <AuthShellCommandMenu>
        <ShellLayout
          brand={<ShellProductSidebarBrand />}
          breadcrumbs={<AuthAccountBreadcrumbs />}
          userMenu={<AccountUserMenuLoader />}
          languageSelector={<HeaderLanguageSelector />}
          navigation={<AuthAccountSidebarNav />}
        >
          <Suspense fallback={<AuthAccountSessionFallback />}>
            <AuthAccountSessionGate params={params}>
              <AuthAccountSettingsDialog>
                {children}
                <ActivityDestinationHighlight />
              </AuthAccountSettingsDialog>
            </AuthAccountSessionGate>
          </Suspense>
        </ShellLayout>
      </AuthShellCommandMenu>
    </AuthAccountFormatProvider>
  )
}
