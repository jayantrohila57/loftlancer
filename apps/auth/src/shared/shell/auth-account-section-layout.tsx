import { ShellSubHeader } from "@features/shell"
import type { AccountSectionKey } from "@modules/shell"
import { AccountSectionSubnav } from "@modules/shell"
import Shell from "@packages/ui/components/shell"
import type { LucideIcon } from "lucide-react"
import type { ReactNode } from "react"
import { AuthAccountSectionText } from "./auth-account-section-title.client"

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
    <Shell.Panel>
      <ShellSubHeader
        action={action}
        description={
          <AuthAccountSectionText
            section={section}
            fallback={description}
            kind="description"
          />
        }
        headingLevel={1}
        icon={icon}
        title={<AuthAccountSectionText section={section} fallback={title} />}
      >
        <div className="min-w-0 md:hidden">
          <AccountSectionSubnav section={section} />
        </div>
      </ShellSubHeader>
      <Shell.Scroll>{children}</Shell.Scroll>
    </Shell.Panel>
  )
}
