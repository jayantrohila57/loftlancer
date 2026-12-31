"use client"

import { Badge } from "@packages/ui/components/badge"
import { PricingCard } from "@packages/ui/components/pricing-card"
import { Tabs, TabsList, TabsTab } from "@packages/ui/components/tabs"
import { useLocale, useTranslations } from "next-intl"
import { useState } from "react"
import { WebSitePricingComparisonClient } from "@/shared/marketing/web-site-pricing-comparison.client"
import { WebSitePricingCta } from "@/shared/marketing/web-site-pricing-cta.client"
import { WebSitePricingFaqClient } from "@/shared/marketing/web-site-pricing-faq.client"
import type { PricingPeriod } from "@/shared/pricing/web-pricing-preview"
import { sandboxCheckoutPrice } from "@/shared/pricing/web-pricing-preview"
import type { WebPricingPlanView } from "@/shared/pricing/web-pricing-types"

const PRICING_TIERS = [
  { id: "starter", contactSales: false },
  { id: "pro", contactSales: false, featured: true },
  { id: "studio", contactSales: true },
  { id: "enterprise", contactSales: true },
] as const

type PricingTierId = (typeof PRICING_TIERS)[number]["id"]

export interface WebSitePricingSectionClientProps {
  readonly paidPlan: WebPricingPlanView | null
  readonly signInHref: string
}

type PricingTierMessageKey =
  | "name"
  | "description"
  | "priceMonthly"
  | "priceYearly"
  | "cta"
  | "usageLabel"
  | "usageItems"
  | "features"

function tierPath<K extends PricingTierMessageKey>(
  tierId: PricingTierId,
  key: K
) {
  return `tiers.${tierId}.${key}` as const
}

export function WebSitePricingSectionClient({
  paidPlan,
  signInHref,
}: WebSitePricingSectionClientProps) {
  const t = useTranslations("pricingPage")
  const locale = useLocale()
  const [billing, setBilling] = useState<PricingPeriod>("monthly")
  const sandboxPrice = sandboxCheckoutPrice(paidPlan, billing, locale)

  return (
    <section className="mx-auto flex w-full flex-col items-center gap-10 px-4 py-8 sm:px-6 md:py-12">
      <header className="flex max-w-3xl flex-col items-start gap-3 self-start text-left">
        <p className="text-sm font-medium text-muted-foreground">
          {t("eyebrow")}
        </p>
        <h1 className="font-heading text-3xl font-semibold tracking-tight text-balance sm:text-4xl md:text-5xl">
          {t("title")}
        </h1>
        <p className="max-w-2xl text-base text-pretty text-muted-foreground sm:text-lg">
          {t("subtitle")}
        </p>
      </header>

      <p className="w-full rounded-md border border-border bg-muted/40 px-4 py-3 text-sm text-muted-foreground">
        {t("sandboxNotice")}
      </p>

      <div className="flex flex-col items-start gap-3 self-start">
        <Tabs
          onValueChange={(value) => {
            if (value === "monthly" || value === "yearly") {
              setBilling(value)
            }
          }}
          value={billing}
        >
          <TabsList aria-label={t("billingToggleLabel")}>
            <TabsTab value="monthly">{t("billingMonthly")}</TabsTab>
            <TabsTab className="gap-1.5" value="yearly">
              {t("billingYearly")}
              <Badge size="sm" variant="success">
                {t("yearlySaveBadge")}
              </Badge>
            </TabsTab>
          </TabsList>
        </Tabs>
        <p className="text-left text-sm text-muted-foreground">
          {t("billingNote")}
        </p>
      </div>

      <ul className="grid w-full grid-cols-1 gap-2 md:grid-cols-2 xl:grid-cols-4">
        {PRICING_TIERS.map((tier) => {
          const { id: tierId, contactSales } = tier
          const highlighted = "featured" in tier && tier.featured === true
          const features = t.raw(tierPath(tierId, "features")) as string[]
          const usageItems = t.raw(tierPath(tierId, "usageItems")) as string[]
          const monthlyPrice = t(tierPath(tierId, "priceMonthly"))
          const yearlyPrice = t(tierPath(tierId, "priceYearly"))
          const displayPrice =
            tierId === "pro" && sandboxPrice !== null
              ? sandboxPrice
              : billing === "monthly"
                ? monthlyPrice
                : yearlyPrice
          const periodLabel =
            billing === "monthly" ? t("perMonth") : t("perYear")

          return (
            <li key={tierId} className="flex min-h-0">
              <PricingCard
                title={t(tierPath(tierId, "name"))}
                description={t(tierPath(tierId, "description"))}
                badge={highlighted ? t("popularBadge") : undefined}
                price={displayPrice}
                period={periodLabel}
                usageLabel={t(tierPath(tierId, "usageLabel"))}
                usageItems={usageItems}
                features={features}
                highlighted={highlighted}
                action={
                  <WebSitePricingCta
                    className="w-full"
                    billing={billing}
                    kind={
                      contactSales
                        ? "contact"
                        : highlighted
                          ? "checkout"
                          : "start"
                    }
                    label={t(tierPath(tierId, "cta"))}
                    paidPlan={paidPlan}
                    signInHref={signInHref}
                    size="lg"
                    variant={highlighted ? "default" : "outline"}
                  />
                }
              />
            </li>
          )
        })}
      </ul>

      <div className="w-full self-start border-t border-border/60 pt-10">
        <WebSitePricingComparisonClient
          billing={billing}
          sandboxPrice={sandboxPrice}
          paidPlan={paidPlan}
          signInHref={signInHref}
        />
      </div>

      <div className="w-full self-start border-t border-border/60 pt-10">
        <WebSitePricingFaqClient />
      </div>
    </section>
  )
}
