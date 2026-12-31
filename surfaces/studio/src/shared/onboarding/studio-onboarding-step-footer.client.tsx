"use client"

import { Button } from "@packages/ui/components/button"
import { toastManager } from "@packages/ui/components/toast"
import { ArrowLeft, ArrowRight, LoaderCircle } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { Link, usePathname } from "@/shared/i18n/studio.i18n"
import { studioAbsolutePath } from "@/shared/org/studio-org.paths"
import { completeStudioOnboardingInviteForClient } from "./studio-onboarding.actions.server"
import type { StudioOnboardingStepId } from "./studio-onboarding.config"
import { useStudioOnboardingPlanSelection } from "./studio-onboarding-plan-selection.client"

const previousPaths: Partial<Record<StudioOnboardingStepId, string>> = {
  organization: "/onboarding",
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
      disabled={selected !== "starter" || pending}
      aria-busy={pending}
    >
      {pending ? t("onboardingActivatingStarter") : t("onboardingProceedToPay")}
      {pending ? (
        <LoaderCircle aria-hidden className="animate-spin" />
      ) : (
        <ArrowRight aria-hidden />
      )}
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
  const { pending, setPending } = useStudioOnboardingPlanSelection()
  const previous = previousPaths[step]
  const locale = useLocale()
  const pathname = usePathname()
  const isCheckoutSuccess =
    step === "plan" && pathname.endsWith("/plan/checkout/success")
  return (
    <footer className="flex shrink-0 flex-wrap items-center justify-end gap-2 bg-background px-3 py-3 sm:px-6 sm:py-4">
      {previous ? (
        <Button
          render={<Link href={previous} />}
          variant="ghost"
          disabled={pending}
        >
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
      ) : nextHref && step !== "organization" ? (
        <Button render={<Link href={nextHref} />}>
          {t("next")}
          <ArrowRight aria-hidden />
        </Button>
      ) : step === "organization" ? (
        <Button
          type="submit"
          form="studio-onboarding-organization-form"
          disabled={pending}
          aria-busy={pending}
        >
          {pending
            ? t(nextHref ? "loading" : "creatingOrganization")
            : t(nextHref ? "next" : "createOrganization")}
          {pending ? (
            <LoaderCircle aria-hidden className="animate-spin" />
          ) : (
            <ArrowRight aria-hidden />
          )}
        </Button>
      ) : (
        <Button
          disabled={pending}
          aria-busy={pending}
          onClick={async () => {
            if (pending) return
            setPending(true)
            try {
              const { slug } =
                await completeStudioOnboardingInviteForClient(locale)
              window.location.assign(studioAbsolutePath(locale, `/${slug}`))
            } catch {
              setPending(false)
              toastManager.add({ title: t("operationFailed"), type: "error" })
            }
          }}
          type="button"
        >
          {pending ? t("loading") : t("onboardingFinishInvitationStep")}
          {pending && <LoaderCircle aria-hidden className="animate-spin" />}
        </Button>
      )}
    </footer>
  )
}
