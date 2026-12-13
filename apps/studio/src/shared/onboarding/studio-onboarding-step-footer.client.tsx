"use client"

import { Button } from "@packages/ui/components/button"
import { ArrowLeft, ArrowRight } from "lucide-react"
import { useTranslations } from "next-intl"
import { Link } from "@/shared/i18n/studio.i18n"
import type { StudioOnboardingStepId } from "./studio-onboarding.config"

const previousPaths: Partial<Record<StudioOnboardingStepId, string>> = {
  plan: "/onboarding/organization",
  invite: "/onboarding/plan",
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
      {nextHref ? (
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
    </footer>
  )
}
