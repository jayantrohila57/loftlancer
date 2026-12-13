import Shell from "@packages/ui/components/shell"
import type { ReactNode } from "react"

export default function StudioSelectionLayout({
  children,
}: {
  readonly children: ReactNode
}) {
  return (
    <Shell>
      <Shell.Frame>
        <Shell.Main variant="dashboard">{children}</Shell.Main>
      </Shell.Frame>
    </Shell>
  )
}
