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
      <Shell.Frame className="bg-sidebar">
        <StudioOnboardingHeader />
        <Shell.Main className="bg-sidebar" variant="dashboard">
          {children}
        </Shell.Main>
      </Shell.Frame>
    </Shell>
  )
}
