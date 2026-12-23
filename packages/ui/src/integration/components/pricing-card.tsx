import { Badge } from "@packages/ui/components/badge"
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardPanel,
  CardTitle,
} from "@packages/ui/components/card"
import { cn } from "@packages/ui/lib/utils"
import { Check } from "lucide-react"
import type { ReactNode } from "react"

export function PricingCard({
  title,
  description,
  badge,
  price,
  period,
  usageLabel,
  usageItems,
  features,
  action,
  highlighted,
}: {
  readonly title: ReactNode
  readonly description: ReactNode
  readonly badge?: ReactNode
  readonly price?: ReactNode
  readonly period?: ReactNode
  readonly usageLabel?: ReactNode
  readonly usageItems?: readonly string[]
  readonly features: readonly ReactNode[]
  readonly action: ReactNode
  readonly highlighted?: boolean
}) {
  return (
    <Card
      className={cn(
        "h-full w-full rounded-lg before:rounded-[calc(var(--radius-lg)-1px)]",
        highlighted &&
          "z-1 border-primary shadow-md ring-1 ring-primary/20 md:-my-1 md:py-1"
      )}
    >
      <CardHeader className="gap-3 pb-4">
        <div className="flex w-full items-start justify-between gap-3">
          <CardTitle className="text-xl">{title}</CardTitle>
          {badge ? (
            <Badge className="shrink-0" variant="secondary">
              {badge}
            </Badge>
          ) : null}
        </div>
        <CardDescription className="text-pretty">{description}</CardDescription>
        {price ? (
          <div className="pt-1">
            <p className="font-heading text-4xl font-semibold tracking-tight tabular-nums">
              {price}
              <span className="text-base font-normal text-muted-foreground">
                {period}
              </span>
            </p>
          </div>
        ) : null}
        {usageLabel ? (
          <div className="border-t border-border/60 pt-3">
            <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
              {usageLabel}
            </p>
            <ul className="mt-1.5 flex flex-col gap-1">
              {usageItems?.map((item) => (
                <li
                  key={item}
                  className="flex items-center gap-2 text-sm text-muted-foreground"
                >
                  <span
                    aria-hidden
                    className="size-1 shrink-0 rounded-full bg-muted-foreground/70"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </CardHeader>
      <CardPanel className="flex flex-1 flex-col gap-4 pt-0">
        <ul className="flex flex-col gap-2.5">
          {features.map((feature, index) => (
            <li
              key={typeof feature === "string" ? feature : index}
              className="flex items-start gap-2 text-sm text-foreground/90"
            >
              <Check
                aria-hidden
                className="mt-0.5 size-4 shrink-0 text-primary"
              />
              <span>{feature}</span>
            </li>
          ))}
        </ul>
      </CardPanel>
      <CardFooter className="mt-auto border-0 pt-2 pb-6">{action}</CardFooter>
    </Card>
  )
}
