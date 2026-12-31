"use client"

import { PricingComparison } from "@packages/ui/components/pricing-comparison"
import type { LucideIcon } from "lucide-react"
import { Check, Headphones, Layers, Minus, Users } from "lucide-react"
import { useTranslations } from "next-intl"
import type { ReactNode } from "react"

export const PRICING_COMPARISON_TIERS = [
  { id: "starter", contactSales: false, highlighted: false },
  { id: "pro", contactSales: false, highlighted: true },
  { id: "studio", contactSales: true, highlighted: false },
  { id: "enterprise", contactSales: true, highlighted: false },
] as const

type ComparisonTierId = (typeof PRICING_COMPARISON_TIERS)[number]["id"]

type CellValue = boolean | string

interface ComparisonFeatureRow {
  readonly label: string
  readonly values: Record<ComparisonTierId, CellValue>
}

interface ComparisonFeatureGroup {
  readonly id: string
  readonly title: string
  readonly icon: LucideIcon
  readonly rows: readonly ComparisonFeatureRow[]
}

const FEATURE_GROUPS: readonly ComparisonFeatureGroup[] = [
  {
    id: "platform",
    title: "Platform",
    icon: Layers,
    rows: [
      {
        label: "Usage",
        values: {
          starter: "Limited",
          pro: "Standard",
          studio: "4× Pro",
          enterprise: "Custom",
        },
      },
      {
        label: "Active projects",
        values: {
          starter: "2",
          pro: true,
          studio: true,
          enterprise: true,
        },
      },
      {
        label: "Agent-ready work breakdowns",
        values: {
          starter: false,
          pro: true,
          studio: true,
          enterprise: true,
        },
      },
      {
        label: "Scope templates & versioning",
        values: {
          starter: true,
          pro: true,
          studio: true,
          enterprise: true,
        },
      },
      {
        label: "Integrations & webhooks",
        values: {
          starter: false,
          pro: true,
          studio: true,
          enterprise: true,
        },
      },
    ],
  },
  {
    id: "collaboration",
    title: "Collaboration",
    icon: Users,
    rows: [
      {
        label: "Team seats",
        values: {
          starter: "1",
          pro: "1 (+ add-ons)",
          studio: "Up to 10",
          enterprise: "Unlimited",
        },
      },
      {
        label: "Shared workspaces",
        values: {
          starter: false,
          pro: false,
          studio: true,
          enterprise: true,
        },
      },
      {
        label: "Client portal branding",
        values: {
          starter: false,
          pro: false,
          studio: true,
          enterprise: true,
        },
      },
      {
        label: "Audit trail & approvals",
        values: {
          starter: false,
          pro: false,
          studio: true,
          enterprise: true,
        },
      },
      {
        label: "SSO & advanced security",
        values: {
          starter: false,
          pro: false,
          studio: true,
          enterprise: true,
        },
      },
    ],
  },
  {
    id: "support",
    title: "Support",
    icon: Headphones,
    rows: [
      {
        label: "Email support",
        values: {
          starter: true,
          pro: true,
          studio: true,
          enterprise: true,
        },
      },
      {
        label: "Priority support SLA",
        values: {
          starter: "48h",
          pro: "24h",
          studio: "4h",
          enterprise: "1h",
        },
      },
      {
        label: "Dedicated success manager",
        values: {
          starter: false,
          pro: false,
          studio: true,
          enterprise: true,
        },
      },
      {
        label: "Custom contracts & compliance",
        values: {
          starter: false,
          pro: false,
          studio: false,
          enterprise: true,
        },
      },
    ],
  },
]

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
  tierId: ComparisonTierId,
  key: K
) {
  return `tiers.${tierId}.${key}` as const
}

function ComparisonCell({
  includedLabel,
  notIncludedLabel,
  value,
}: {
  readonly includedLabel: string
  readonly notIncludedLabel: string
  readonly value: CellValue
}) {
  if (value === true) {
    return (
      <>
        <Check
          aria-hidden
          className="mx-auto size-4 stroke-[2.5] text-foreground"
        />
        <span className="sr-only">{includedLabel}</span>
      </>
    )
  }
  if (value === false) {
    return (
      <>
        <Minus
          aria-hidden
          className="mx-auto size-4 text-muted-foreground/45"
        />
        <span className="sr-only">{notIncludedLabel}</span>
      </>
    )
  }
  return <span className="text-sm text-muted-foreground">{value}</span>
}

export interface WebSitePricingComparisonClientProps {
  readonly billing: "monthly" | "yearly"
  readonly renderAction: (
    tier: "starter" | "pro" | "studio" | "enterprise",
    size: "sm" | "lg"
  ) => ReactNode
  readonly tierCount?: 3 | 4
  readonly starterPrice?: string
  readonly priceOverrides?: Partial<Record<ComparisonTierId, string>>
  readonly textLabels?: Readonly<Record<string, string>>
  readonly formatStarterPrice?: (amount: number) => string
}

export function SharedPricingComparison({
  billing,
  renderAction,
  tierCount = 4,
  starterPrice,
  priceOverrides,
  textLabels,
  formatStarterPrice,
}: WebSitePricingComparisonClientProps) {
  const t = useTranslations("pricingPage")
  const localized = (label: string) => textLabels?.[label] ?? label
  const periodLabel = billing === "monthly" ? t("perMonth") : t("perYear")

  return (
    <div className="flex w-full flex-col gap-6">
      <header className="flex max-w-3xl flex-col items-start gap-3 self-start text-left">
        <h2 className="font-heading text-2xl font-semibold tracking-tight sm:text-3xl">
          {t("comparisonTitle")}
        </h2>
        <p className="max-w-2xl text-base text-pretty text-muted-foreground sm:text-lg">
          {t("comparisonDescription")}
        </p>
      </header>

      <PricingComparison
        label={null}
        columns={PRICING_COMPARISON_TIERS.slice(0, tierCount).map((tier) => ({
          id: tier.id,
          highlighted: tier.highlighted,
          heading: (
            <div className="flex flex-col items-center gap-2 px-1">
              <span className="font-heading text-base font-semibold text-foreground">
                {t(tierPath(tier.id, "name"))}
              </span>
              <p className="font-heading text-xl font-semibold tracking-tight tabular-nums">
                {priceOverrides?.[tier.id] ??
                  (tier.id === "starter" && (formatStarterPrice || starterPrice)
                    ? (formatStarterPrice?.(0) ?? starterPrice)
                    : t(
                        tierPath(
                          tier.id,
                          billing === "monthly" ? "priceMonthly" : "priceYearly"
                        )
                      ))}
                <span className="text-sm font-normal text-muted-foreground">
                  {periodLabel}
                </span>
              </p>
              {renderAction(tier.id, "sm")}
            </div>
          ),
        }))}
        rows={FEATURE_GROUPS.flatMap((group) => [
          {
            id: group.id,
            label: (
              <span className="flex items-center gap-2 font-medium">
                <group.icon aria-hidden className="size-4 shrink-0" />
                {localized(group.title)}
              </span>
            ),
            values: {},
          },
          ...group.rows.map((row) => ({
            id: `${group.id}-${row.label}`,
            label: localized(row.label),
            values: Object.fromEntries(
              PRICING_COMPARISON_TIERS.slice(0, tierCount).map((tier) => [
                tier.id,
                <ComparisonCell
                  key={tier.id}
                  includedLabel={t("comparisonIncluded")}
                  notIncludedLabel={t("comparisonNotIncluded")}
                  value={
                    typeof row.values[tier.id] === "string"
                      ? localized(row.values[tier.id] as string)
                      : row.values[tier.id]
                  }
                />,
              ])
            ),
          })),
        ])}
      />
    </div>
  )
}
