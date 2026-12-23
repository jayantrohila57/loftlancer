"use client"

import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@packages/ui/components/alert"
import { Badge } from "@packages/ui/components/badge"
import { Button } from "@packages/ui/components/button"
import { PricingCard } from "@packages/ui/components/pricing-card"
import { SharedPricingComparison } from "@packages/ui/components/shared-pricing-comparison"
import { Tabs, TabsList, TabsTab } from "@packages/ui/components/tabs"
import { CircleCheck } from "lucide-react"
import { useFormatter, useLocale, useTranslations } from "next-intl"
import { useState } from "react"
import { continueStudioOnboardingPlan } from "@/shared/onboarding/studio-onboarding.actions.server"
import { useStudioOnboardingPlanSelection } from "@/shared/onboarding/studio-onboarding-plan-selection.client"

type PricingTier = "starter" | "pro" | "studio" | "enterprise"
const tiers = ["starter", "pro", "studio"] as const

export function StudioOnboardingPlanStep({
  completed = false,
}: {
  readonly completed?: boolean
}) {
  const t = useTranslations("pricingPage")
  const ui = useTranslations("ui")
  const locale = useLocale()
  const format = useFormatter()
  const starterPrice = format.number(0, { style: "currency", currency: "INR" })
  const [billing, setBilling] = useState<"monthly" | "yearly">("monthly")
  const { selected, setSelected, setPending } =
    useStudioOnboardingPlanSelection()
  const [error, setError] = useState<string | null>(null)

  function renderAction(tier: PricingTier, size: "sm" | "lg") {
    if (tier === "enterprise") return null
    if (completed)
      return (
        <Button
          className="w-full"
          type="button"
          size={size}
          variant="outline"
          disabled
        >
          {ui(
            tier === "starter"
              ? "onboardingCurrentPlan"
              : "onboardingUpgradeComingSoon"
          )}
        </Button>
      )
    return (
      <Button
        className="w-full"
        type="button"
        size={size}
        variant={selected === tier ? "default" : "outline"}
        aria-pressed={selected === tier}
        onClick={() => setSelected(tier)}
      >
        {selected === tier
          ? ui("onboardingPlanSelected")
          : tier === "studio"
            ? ui("onboardingPlanSelect")
            : t(`tiers.${tier}.cta`)}
      </Button>
    )
  }

  async function onContinue() {
    if (!selected) return
    setError(null)
    setPending(true)
    try {
      if (selected !== "starter")
        throw new Error(ui("onboardingPaidCheckoutUnavailable"))
      const result = await continueStudioOnboardingPlan(locale, "free")
      if (result?.setupUrl) window.location.assign(result.setupUrl)
    } catch (err) {
      setError(err instanceof Error ? err.message : ui("operationFailed"))
      setPending(false)
    }
  }

  return (
    <form
      id="studio-onboarding-plan-form"
      className="flex w-full flex-col gap-5"
      onSubmit={(event) => {
        event.preventDefault()
        void onContinue()
      }}
    >
      {completed ? (
        <Alert variant="success" role="status">
          <CircleCheck aria-hidden />
          <AlertTitle>{ui("onboardingCurrentPlanTitle")}</AlertTitle>
          <AlertDescription>
            {ui("onboardingPlanAlreadySetUp")}
          </AlertDescription>
        </Alert>
      ) : null}
      <div className="flex flex-col items-start gap-3">
        <Tabs
          value={billing}
          onValueChange={(value) => {
            if (value === "monthly" || value === "yearly") setBilling(value)
          }}
        >
          <TabsList aria-label={t("billingToggleLabel")}>
            <TabsTab value="monthly">{t("billingMonthly")}</TabsTab>
            <TabsTab value="yearly" className="gap-1.5">
              {t("billingYearly")}
              <Badge size="sm" variant="success">
                {t("yearlySaveBadge")}
              </Badge>
            </TabsTab>
          </TabsList>
        </Tabs>
        <p className="text-sm text-muted-foreground">
          {completed ? ui("onboardingPricingPreviewNote") : t("billingNote")}
        </p>
      </div>
      {!completed ? (
        <p className="text-sm text-muted-foreground" role="note">
          {ui("onboardingPricingPreviewNote")}
        </p>
      ) : null}
      {!completed ? (
        <p className="text-sm text-muted-foreground">
          {ui("onboardingFreePaymentDescription")}
        </p>
      ) : null}
      <ul className="grid w-full grid-cols-1 gap-2 md:grid-cols-2 xl:grid-cols-3">
        {tiers.map((tier) => (
          <li key={tier} className="flex min-h-0">
            <PricingCard
              title={t(`tiers.${tier}.name`)}
              description={t(`tiers.${tier}.description`)}
              badge={
                completed && tier === "starter"
                  ? ui("onboardingCurrentPlan")
                  : tier === "pro"
                    ? t("popularBadge")
                    : undefined
              }
              price={
                tier === "starter"
                  ? starterPrice
                  : t(
                      `tiers.${tier}.${billing === "monthly" ? "priceMonthly" : "priceYearly"}`
                    )
              }
              period={t(billing === "monthly" ? "perMonth" : "perYear")}
              usageLabel={t(`tiers.${tier}.usageLabel`)}
              usageItems={t.raw(`tiers.${tier}.usageItems`) as string[]}
              features={t.raw(`tiers.${tier}.features`) as string[]}
              highlighted={completed ? tier === "starter" : tier === "pro"}
              action={renderAction(tier, "lg")}
            />
          </li>
        ))}
      </ul>
      <div className="border-t border-border/60 pt-8">
        <SharedPricingComparison
          billing={billing}
          tierCount={3}
          starterPrice={starterPrice}
          formatStarterPrice={(amount) =>
            format.number(amount, { style: "currency", currency: "INR" })
          }
          renderAction={renderAction}
        />
      </div>
      {error ? (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}
    </form>
  )
}
