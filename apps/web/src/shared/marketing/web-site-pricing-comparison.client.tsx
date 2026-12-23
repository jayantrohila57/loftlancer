"use client"

import { SharedPricingComparison } from "@packages/ui/components/shared-pricing-comparison"
import { useTranslations } from "next-intl"
import { WebSitePricingCta } from "@/shared/marketing/web-site-pricing-cta.client"
import type { WebPricingPlanView } from "@/shared/pricing/web-pricing-types"

export function WebSitePricingComparisonClient({
  billing,
  paidPlan,
  signInHref,
}: {
  readonly billing: "monthly" | "yearly"
  readonly paidPlan: WebPricingPlanView | null
  readonly signInHref: string
}) {
  const t = useTranslations("pricingPage")
  return (
    <SharedPricingComparison
      billing={billing}
      renderAction={(tier, size) => (
        <WebSitePricingCta
          className="w-full max-w-[9.5rem] rounded-full"
          kind={
            tier === "starter"
              ? "start"
              : tier === "pro"
                ? "checkout"
                : "contact"
          }
          label={t(`tiers.${tier}.cta`)}
          paidPlan={paidPlan}
          signInHref={signInHref}
          size={size}
          variant={tier === "pro" ? "default" : "outline"}
        />
      )}
    />
  )
}
