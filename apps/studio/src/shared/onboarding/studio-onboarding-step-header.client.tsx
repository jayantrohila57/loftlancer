"use client"

import { CreditCard, Users } from "lucide-react"
import { useTranslations } from "next-intl"

export function StudioOnboardingStepHeader({
  step,
}: {
  readonly step: "plan" | "invite"
}) {
  const t = useTranslations("ui")
  const Icon = step === "plan" ? CreditCard : Users
  return (
    <header className="shrink-0 border-b border-border px-5 py-5 sm:px-6 md:pt-6">
      <div className="flex items-start gap-3">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-border bg-background">
          <Icon aria-hidden className="size-5" />
        </div>
        <div className="space-y-1">
          <h1 className="text-lg font-semibold text-foreground">
            {t(step === "plan" ? "onboardingPlanStep" : "onboardingInviteStep")}
          </h1>
          <p className="text-sm text-muted-foreground">
            {t(
              step === "plan"
                ? "onboardingChoosePlanDescription"
                : "onboardingInviteStepDescription"
            )}
          </p>
        </div>
      </div>
    </header>
  )
}
