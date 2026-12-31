import type { LucideIcon } from "lucide-react"
import type { ReactNode } from "react"

export function StudioOnboardingContentHeader({
  children,
  description,
  icon: Icon,
  title,
}: {
  readonly children?: ReactNode
  readonly description: ReactNode
  readonly icon: LucideIcon
  readonly title: ReactNode
}) {
  return (
    <header className="shrink-0 bg-background">
      <div className="flex min-w-0 items-start gap-3 px-5 pt-3 pb-2 sm:px-6 md:pt-7 md:pb-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted text-foreground">
          <Icon aria-hidden className="size-5" strokeWidth={1.75} />
        </span>
        <div className="min-w-0 space-y-1">
          <h1 className="text-lg font-semibold tracking-tight md:text-xl">
            {title}
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {description}
          </p>
        </div>
      </div>
      {children}
    </header>
  )
}
