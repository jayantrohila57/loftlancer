import Shell from "@packages/ui/components/shell"
import type { LucideIcon } from "lucide-react"
import type { ReactNode } from "react"

export interface ShellSubHeaderProps {
  /** Buttons or other controls aligned to the right of the title block. */
  readonly action?: ReactNode
  /** Extra content under the title row, such as section tabs. */
  readonly children?: ReactNode
  readonly description: ReactNode
  readonly icon: LucideIcon
  readonly title: ReactNode
  readonly headingLevel?: 1 | 2
}

export function ShellSubHeader({
  action,
  children,
  description,
  icon: Icon,
  title,
  headingLevel = 2,
}: ShellSubHeaderProps) {
  const Heading = headingLevel === 1 ? "h1" : "h2"
  return (
    <Shell.SubHeader>
      <div className="flex min-w-0 items-center gap-3 px-3 py-3 sm:px-4">
        <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-muted text-foreground">
          <Icon className="size-5" strokeWidth={1.75} />
        </div>
        <div className="flex min-w-0 flex-1 items-center justify-between gap-4">
          <div className="min-w-0">
            <Heading className="text-base leading-tight font-semibold">
              {title}
            </Heading>
            <p className="text-sm text-muted-foreground">{description}</p>
          </div>
          {action ? <div className="shrink-0">{action}</div> : null}
        </div>
      </div>
      {children}
    </Shell.SubHeader>
  )
}
