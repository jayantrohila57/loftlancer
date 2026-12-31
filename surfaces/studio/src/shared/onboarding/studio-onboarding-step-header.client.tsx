"use client"

import { CreditCard, Users } from "lucide-react"
import { useTranslations } from "next-intl"
import type { ReactNode } from "react"

import { StudioOnboardingContentHeader } from "./studio-onboarding-content-header"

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
    <StudioOnboardingContentHeader
      description={t(
        step === "plan"
          ? "onboardingChoosePlanDescription"
          : "onboardingInviteStepDescription"
      )}
      icon={Icon}
      title={t(step === "plan" ? "onboardingPlanStep" : "onboardingInviteStep")}
    >
      {children}
    </StudioOnboardingContentHeader>
  )
}
