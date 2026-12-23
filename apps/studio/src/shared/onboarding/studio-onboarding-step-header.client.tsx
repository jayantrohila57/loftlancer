"use client"

import { ShellSubHeader } from "@features/shell"
import { CreditCard, Users } from "lucide-react"
import { useTranslations } from "next-intl"
import type { ReactNode } from "react"

export function StudioOnboardingStepHeader({
  step,
  children,
}: {
  readonly step: "plan" | "invite"
  readonly children?: ReactNode
}) {
  const t = useTranslations("ui")
  const Icon = step === "plan" ? CreditCard : Users
  return (
    <ShellSubHeader
      description={t(
        step === "plan"
          ? "onboardingChoosePlanDescription"
          : "onboardingInviteStepDescription"
      )}
      icon={Icon}
      title={t(step === "plan" ? "onboardingPlanStep" : "onboardingInviteStep")}
    >
      {children}
    </ShellSubHeader>
  )
}
