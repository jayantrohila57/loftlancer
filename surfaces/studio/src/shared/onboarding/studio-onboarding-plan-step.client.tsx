"use client"

import { FormKit } from "@features/form-kit"

import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@packages/ui/components/alert"
import { Button } from "@packages/ui/components/button"
import { PricingCard } from "@packages/ui/components/pricing-card"
import { SharedPricingComparison } from "@packages/ui/components/shared-pricing-comparison"
import { Tabs, TabsList, TabsTab } from "@packages/ui/components/tabs"
import { CircleCheck } from "lucide-react"
import { useFormatter, useLocale, useTranslations } from "next-intl"
import { useState } from "react"
import { z } from "zod"
import { continueStudioOnboardingPlan } from "@/shared/onboarding/studio-onboarding.actions.server"
import { useStudioOnboardingPlanSelection } from "@/shared/onboarding/studio-onboarding-plan-selection.client"
import { studioAbsolutePath } from "@/shared/org/studio-org.paths"

class LocalPlanError extends Error {}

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
  const starterPrice = format.number(0, { style: "currency", currency: "USD" })
  const [billing, setBilling] = useState<"monthly" | "yearly">("monthly")
  const { selected, setSelected, pending, setPending } =
    useStudioOnboardingPlanSelection()
  const schema = z.object({ plan: z.enum(tiers).nullable() })

  function renderAction(
    tier: PricingTier,
    size: "sm" | "lg",
    onSelect: (value: (typeof tiers)[number]) => void
  ) {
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
        disabled={pending || tier !== "starter"}
        onClick={() => onSelect(tier)}
      >
        {selected === tier
          ? ui("onboardingPlanSelected")
          : tier === "starter"
            ? t(`tiers.${tier}.cta`)
            : ui("onboardingUpgradeComingSoon")}
      </Button>
    )
  }

  async function onContinue({ plan }: z.output<typeof schema>) {
    if (!plan || completed) return
    setPending(true)
    try {
      if (plan !== "starter")
        throw new LocalPlanError(ui("onboardingPaidCheckoutUnavailable"))
      const result = await continueStudioOnboardingPlan(locale, "free")
      if (!result.ok) {
        const messages = {
          paid_disabled: "onboardingPaidCheckoutUnavailable",
          starter_forbidden: "onboardingStarterPermissionDenied",
          invalid_request: "operationFailed",
          starter_unavailable: "onboardingStarterUnavailable",
        } as const
        throw new LocalPlanError(ui(messages[result.code]))
      }
      if (result.next !== "invite")
        throw new LocalPlanError(ui("onboardingStarterUnavailable"))
      window.location.assign(studioAbsolutePath(locale, "/onboarding/invite"))
    } catch (err) {
      setPending(false)
      throw err instanceof LocalPlanError
        ? err
        : new LocalPlanError(ui("onboardingStarterUnavailable"))
    }
  }

  return (
    <FormKit
      id="studio-onboarding-plan-form"
      className="flex w-full flex-col gap-5"
      lang={locale}
      schema={schema}
      defaultValues={{ plan: selected }}
      isPending={pending}
      fallbackError={ui("operationFailed")}
      mapServerError={(error) => ({
        form:
          error instanceof LocalPlanError
            ? error.message
            : ui("onboardingStarterUnavailable"),
      })}
      onSubmit={onContinue}
    >
      {({ setValue }) => {
        function selectPlan(value: (typeof tiers)[number]) {
          setValue("plan", value)
          setSelected(value)
        }

        return (
          <>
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
                  if (value === "monthly" || value === "yearly")
                    setBilling(value)
                }}
              >
                <TabsList aria-label={t("billingToggleLabel")}>
                  <TabsTab value="monthly">{t("billingMonthly")}</TabsTab>
                  <TabsTab value="yearly">{t("billingYearly")}</TabsTab>
                </TabsList>
              </Tabs>
              <p className="text-sm text-muted-foreground" role="note">
                {ui("onboardingPricingPreviewNote")}
              </p>
            </div>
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
                    highlighted={
                      completed ? tier === "starter" : tier === "pro"
                    }
                    action={renderAction(tier, "lg", selectPlan)}
                  />
                </li>
              ))}
            </ul>
            <div className="pt-6">
              <SharedPricingComparison
                billing={billing}
                tierCount={3}
                starterPrice={starterPrice}
                formatStarterPrice={(amount) =>
                  format.number(amount, { style: "currency", currency: "USD" })
                }
                renderAction={(tier, size) =>
                  renderAction(tier, size, selectPlan)
                }
              />
            </div>
          </>
        )
      }}
    </FormKit>
  )
}
