import { formatPricingAmount } from "./web-pricing-money"
import type { WebPricingPlanView } from "./web-pricing-types"

export type PricingPeriod = "monthly" | "yearly"

/** The marketing preview is not a purchasable plan; only the matching catalog plan is. */
export function hasSandboxCheckout(
  plan: WebPricingPlanView | null,
  billing: PricingPeriod
): plan is WebPricingPlanView & { priceAmount: number; currency: string } {
  return (
    plan !== null &&
    plan.tier === "paid" &&
    plan.interval === (billing === "monthly" ? "month" : "year") &&
    plan.priceAmount !== null &&
    Number.isFinite(plan.priceAmount) &&
    plan.priceAmount >= 0 &&
    typeof plan.currency === "string" &&
    /^[A-Za-z]{3}$/.test(plan.currency)
  )
}

export function sandboxCheckoutPrice(
  plan: WebPricingPlanView | null,
  billing: PricingPeriod,
  locale: string
): string | null {
  if (!hasSandboxCheckout(plan, billing)) return null
  try {
    return formatPricingAmount({
      amount: plan.priceAmount,
      currency: plan.currency,
      locale,
    })
  } catch {
    return null
  }
}
