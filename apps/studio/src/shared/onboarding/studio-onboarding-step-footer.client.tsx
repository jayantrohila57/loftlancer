"use client"

import { Button } from "@packages/ui/components/button"
import { ArrowLeft, ArrowRight } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { Link, usePathname } from "@/shared/i18n/studio.i18n"
import { skipStudioOnboardingInviteStep } from "./studio-onboarding.actions.server"
import type { StudioOnboardingStepId } from "./studio-onboarding.config"
import { useStudioOnboardingPlanSelection } from "./studio-onboarding-plan-selection.client"

const previousPaths: Partial<Record<StudioOnboardingStepId, string>> = {
  plan: "/onboarding/organization",
  invite: "/onboarding/plan",
}

function PlanFooterAction() {
  const t = useTranslations("ui")
  const { selected, pending } = useStudioOnboardingPlanSelection()
  return (
    <Button
      form="studio-onboarding-plan-form"
      type="submit"
      disabled={!selected || pending}
    >
      {t("onboardingProceedToPay")}
      <ArrowRight aria-hidden />
    </Button>
  )
}

export function StudioOnboardingStepFooter({
  step,
  nextHref,
}: {
  readonly step: StudioOnboardingStepId
  readonly nextHref?: string
}) {
  const t = useTranslations("ui")
  const previous = previousPaths[step]
  const locale = useLocale()
  const pathname = usePathname()
  const isCheckoutSuccess =
    step === "plan" && pathname.endsWith("/plan/checkout/success")
  return (
    <footer className="flex shrink-0 items-center justify-end gap-2 border-t border-border px-5 py-3 sm:px-6">
      {previous ? (
        <Button render={<Link href={previous} />} variant="outline">
          <ArrowLeft aria-hidden />
          {t("previous")}
        </Button>
      ) : (
        <Button disabled type="button" variant="outline">
          <ArrowLeft aria-hidden />
          {t("previous")}
        </Button>
      )}
      {isCheckoutSuccess || (step === "plan" && nextHref) ? (
        <Button render={<Link href="/onboarding/invite" />}>
          {t("continueToInvite")}
          <ArrowRight aria-hidden />
        </Button>
      ) : step === "plan" ? (
        <PlanFooterAction />
      ) : nextHref ? (
        <Button render={<Link href={nextHref} />}>
          {t("next")}
          <ArrowRight aria-hidden />
        </Button>
      ) : (
        <Button disabled type="button">
          {t("next")}
          <ArrowRight aria-hidden />
        </Button>
      )}
      {step === "invite" && !nextHref ? (
        <Button
          onClick={() => void skipStudioOnboardingInviteStep(locale)}
          type="button"
          variant="outline"
        >
          {t("skipThisStep")}
        </Button>
      ) : null}
    </footer>
  )
}
