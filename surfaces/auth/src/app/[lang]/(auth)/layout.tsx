import Shell from "@packages/ui/components/shell"
import type { ReactNode } from "react"
import { AuthPortalHeader } from "@/shared/shell/auth-portal-header"

interface AuthPortalLayoutProps {
  readonly children: ReactNode
}

export default function AuthPortalLayout({ children }: AuthPortalLayoutProps) {
  return (
    <Shell>
      <Shell.Frame className="bg-sidebar">
        <AuthPortalHeader />
        <Shell.Main className="bg-sidebar" variant="dashboard">
          {children}
        </Shell.Main>
      </Shell.Frame>
    </Shell>
  )
}
