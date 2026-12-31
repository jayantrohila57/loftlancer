import { ShellSubHeader } from "@features/shell"
import type { AccountSectionKey } from "@modules/shell"
import { AccountSectionSubnav } from "@modules/shell"
import Shell from "@packages/ui/components/shell"
import type { LucideIcon } from "lucide-react"
import type { ReactNode } from "react"
import {
  AuthAccountSectionIdentity,
  AuthAccountSectionText,
} from "./auth-account-section-title.client"

export function AuthAccountSectionLayout({
  action,
  children,
  description,
  icon,
  section,
  title,
}: {
  readonly action?: ReactNode
  readonly children: ReactNode
  readonly description: string
  readonly icon: LucideIcon
  readonly section: AccountSectionKey
  readonly title: string
}) {
  return (
    <AuthAccountSectionIdentity
      section={section}
      title={title}
      description={description}
    >
      <Shell.Panel>
        <ShellSubHeader
          action={action}
          description={<AuthAccountSectionText kind="description" />}
          headingLevel={1}
          icon={icon}
          title={<AuthAccountSectionText />}
        >
          <div className="min-w-0 md:hidden" data-settings-redundant-nav="true">
            <AccountSectionSubnav section={section} />
          </div>
        </ShellSubHeader>
        <Shell.Scroll>{children}</Shell.Scroll>
      </Shell.Panel>
    </AuthAccountSectionIdentity>
  )
}
