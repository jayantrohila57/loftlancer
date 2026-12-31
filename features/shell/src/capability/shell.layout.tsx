import Shell from "@packages/ui/components/shell"
import {
  Sidebar,
  SidebarFooter,
  SidebarHeader,
  SidebarInset,
  SidebarProvider,
} from "@packages/ui/components/sidebar"
import { TooltipProvider } from "@packages/ui/components/tooltip"
import type { ReactNode } from "react"
import { SHELL_MAIN_CONTENT_ID } from "../utils/shell.a11y.constants"
import { ShellHeader } from "./shell.header"
import { ShellSidebarToggle } from "./shell.sidebar-toggle"
import { ShellSkipToMainContent } from "./shell.skip-to-main"

export function ShellLayout({
  breadcrumbs,
  brand,
  children,
  navigation,
  languageSelector,
  userMenu,
}: {
  readonly breadcrumbs?: ReactNode
  readonly brand?: ReactNode
  readonly children: ReactNode
  readonly navigation: ReactNode
  readonly languageSelector?: ReactNode
  readonly userMenu?: ReactNode
}) {
  return (
    <Shell>
      <Shell.Frame>
        <TooltipProvider>
          <SidebarProvider className="flex min-h-0 w-full min-w-0 flex-1">
            <Sidebar collapsible="icon" variant="sidebar">
              {brand ? (
                <SidebarHeader className="flex h-12 shrink-0 flex-row items-center border-b border-sidebar-border p-2">
                  {brand}
                </SidebarHeader>
              ) : null}
              <div className="flex min-h-0 flex-1 flex-col">{navigation}</div>
              <SidebarFooter
                className="flex h-12 shrink-0 flex-row items-center justify-end border-t border-sidebar-border p-2 group-data-[collapsible=icon]:justify-center"
                data-slot="shell-sidebar-collapse-footer"
              >
                <ShellSidebarToggle />
              </SidebarFooter>
            </Sidebar>
            <SidebarInset className="min-h-0 flex-1 p-0">
              <Shell.Inset className="@container/shell" variant="dashboard">
                <ShellSkipToMainContent />
                <ShellHeader
                  breadcrumbs={breadcrumbs}
                  languageSelector={languageSelector}
                  userMenu={userMenu}
                />
                <Shell.Main
                  id={SHELL_MAIN_CONTENT_ID}
                  tabIndex={-1}
                  variant="dashboard"
                >
                  {children}
                </Shell.Main>
              </Shell.Inset>
            </SidebarInset>
          </SidebarProvider>
        </TooltipProvider>
      </Shell.Frame>
    </Shell>
  )
}
