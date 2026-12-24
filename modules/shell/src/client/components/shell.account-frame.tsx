import {
  Frame,
  FrameDescription,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@packages/ui/components/frame"
import Shell from "@packages/ui/components/shell"
import type { ReactNode } from "react"

export function ShellAccountFrame({
  children,
}: {
  readonly children: ReactNode
}) {
  return (
    <Shell.Section className="min-w-0 gap-4" variant="dashboard">
      {children}
    </Shell.Section>
  )
}

export function ShellAccountFrameSection({
  children,
  title,
  description,
  activityTarget,
}: {
  readonly children: ReactNode
  readonly title: string
  readonly description: string
  readonly activityTarget?: string
}) {
  return (
    <Frame className="min-w-0" data-activity-target={activityTarget}>
      <FrameHeader className="px-1 pb-2">
        <FrameTitle role="heading" aria-level={2}>
          {title}
        </FrameTitle>
        <FrameDescription>{description}</FrameDescription>
      </FrameHeader>
      <FramePanel className="min-w-0 p-3 sm:p-4">{children}</FramePanel>
    </Frame>
  )
}
