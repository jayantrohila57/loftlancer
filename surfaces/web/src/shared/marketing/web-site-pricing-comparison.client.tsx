"use client"

import { SharedPricingComparison } from "@packages/ui/components/shared-pricing-comparison"
import { useTranslations } from "next-intl"
import { WebSitePricingCta } from "@/shared/marketing/web-site-pricing-cta.client"
import type { WebPricingPlanView } from "@/shared/pricing/web-pricing-types"

export function WebSitePricingComparisonClient({
  billing,
  sandboxPrice,
  paidPlan,
  signInHref,
}: {
  readonly billing: "monthly" | "yearly"
  readonly sandboxPrice: string | null
  readonly paidPlan: WebPricingPlanView | null
  readonly signInHref: string
}) {
  const t = useTranslations("pricingPage")
  return (
    <SharedPricingComparison
      billing={billing}
      textLabels={Object.fromEntries(
        (
          t.raw("comparisonLabels") as readonly {
            source: string
            label: string
          }[]
        ).map(({ source, label }) => [source, label])
      )}
      priceOverrides={sandboxPrice !== null ? { pro: sandboxPrice } : undefined}
      renderAction={(tier, size) => (
        <WebSitePricingCta
          className="w-full max-w-[9.5rem] rounded-full"
          billing={billing}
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
