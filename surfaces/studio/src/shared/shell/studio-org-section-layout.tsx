import type { ShellSectionTabItem, ShellSubHeaderProps } from "@features/shell"
import {
  ShellSectionLayout,
  ShellSectionSubnav,
  ShellSubHeader,
} from "@features/shell"
import type { ReactNode } from "react"
import { Suspense } from "react"

export function StudioOrgSectionLayout({
  action,
  children,
  description,
  icon,
  tabs,
  title,
  mobileTabsOnly = false,
  headingLevel,
}: {
  readonly action?: ShellSubHeaderProps["action"]
  readonly children: ReactNode
  readonly description: string
  readonly icon: ShellSubHeaderProps["icon"]
  readonly tabs: readonly ShellSectionTabItem[]
  readonly title: string
  readonly mobileTabsOnly?: boolean
  readonly headingLevel?: 1 | 2
}) {
  return (
    <ShellSectionLayout
      header={
        <ShellSubHeader
          action={action}
          description={description}
          icon={icon}
          title={title}
          headingLevel={headingLevel}
        >
          {tabs.length > 0 ? (
            <Suspense fallback={null}>
              <div className={mobileTabsOnly ? "md:hidden" : undefined}>
                <ShellSectionSubnav tabs={tabs} />
              </div>
            </Suspense>
          ) : null}
        </ShellSubHeader>
      }
    >
      {children}
    </ShellSectionLayout>
  )
}
