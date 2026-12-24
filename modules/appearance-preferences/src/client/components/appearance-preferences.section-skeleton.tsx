import type { ReactNode } from "react"

/** Mirrors `FormKit.Section` grid without importing client FormKit. */
export function AppearanceFormSectionSkeleton({
  children,
  description,
  title,
}: {
  readonly children: ReactNode
  readonly description: string
  readonly title: string
}) {
  return (
    <section className="grid w-full min-w-0 gap-2">
      <div className="w-full space-y-1">
        <p className="text-sm font-medium">{title}</p>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      <div className="w-full min-w-0 self-start text-left">{children}</div>
    </section>
  )
}
