import Shell from "@packages/ui/components/shell"
import type { ReactNode } from "react"
import { StudioOnboardingHeader } from "@/shared/shell/studio-onboarding-header"

export const instant = false

export default function OnboardingLayout({
  children,
}: {
  readonly children: ReactNode
}) {
  return (
    <Shell>
      <Shell.Frame className="bg-background [&_[data-slot=alert][role=group]]:m-0 [&_[data-slot=alert][role=group]]:rounded-none [&_[data-slot=alert][role=group]]:border-0 [&_[data-slot=alert][role=group]]:bg-background [&_[data-slot=alert][role=group]]:px-0 max-sm:[&_[data-slot=alert][role=group]_[data-slot=alert-action]]:w-full max-sm:[&_[data-slot=alert][role=group]_[data-slot=alert-action]]:justify-end max-sm:[&_[data-slot=alert][role=group]>*:nth-child(2)]:basis-[calc(100%-3.5rem)] [&_[data-slot=frame-panel-header]_[data-slot=separator]]:hidden [&_[data-slot=shell-bar]]:border-b-0 [&_[data-slot=shell-bar]]:bg-background [&_[data-slot=shell-bar]]:text-foreground [&_[data-slot=shell-sub-header]]:border-b-0 [&_[data-slot=shell-sub-header]]:bg-background [&_[data-slot=shell-subnav]]:bg-background [&_fieldset>button[data-slot=badge]]:h-8 [&_fieldset>button[data-slot=badge]]:rounded-md [&_fieldset>button[data-slot=badge]]:px-2.5 [&_fieldset>button[data-slot=badge]]:py-0">
        <StudioOnboardingHeader />
        <Shell.Main variant="dashboard">{children}</Shell.Main>
      </Shell.Frame>
    </Shell>
  )
}
