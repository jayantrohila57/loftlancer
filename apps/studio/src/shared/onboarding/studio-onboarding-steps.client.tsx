"use client"

import { Progress } from "@packages/ui/components/progress"
import { Skeleton } from "@packages/ui/components/skeleton"
import { cn } from "@packages/ui/lib/utils"
import { Check } from "lucide-react"
import { useTranslations } from "next-intl"
import type { StudioOnboardingStepId } from "./studio-onboarding.config"
import { STUDIO_ONBOARDING_STEPS } from "./studio-onboarding.config"

const details = {
  organization: [
    "onboardingDetailOrganizationChoice",
    "onboardingDetailOrganizationSetup",
  ],
  plan: ["onboardingDetailPlanChoice", "onboardingDetailPlanCheckout"],
  invite: ["onboardingDetailInvitePeople", "onboardingDetailInviteFinish"],
} as const

export type OnboardingStepsProgress = {
  readonly currentStep: StudioOnboardingStepId
  readonly completedSteps: readonly StudioOnboardingStepId[]
  readonly finished: boolean
}

export function StudioOnboardingSteps({
  progress,
}: {
  readonly progress?: OnboardingStepsProgress
}) {
  const t = useTranslations("ui")
  const completed = new Set(progress?.completedSteps ?? [])
  const currentIndex = progress
    ? STUDIO_ONBOARDING_STEPS.findIndex(
        (step) => step.id === progress.currentStep
      )
    : -1
  const percentage = Math.round(
    (completed.size / STUDIO_ONBOARDING_STEPS.length) * 100
  )

  return (
    <aside className="shrink-0 overflow-y-auto border-b border-border px-5 py-5 sm:px-6 md:w-72 md:border-r md:border-b-0 md:py-6 lg:w-80">
      <div className="mb-6 space-y-2">
        <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
          {t("onboarding")}
        </p>
        {progress ? (
          <>
            <p className="text-sm font-medium text-foreground">
              {t("onboardingStepProgress", {
                current: progress.finished
                  ? STUDIO_ONBOARDING_STEPS.length
                  : currentIndex + 1,
                total: STUDIO_ONBOARDING_STEPS.length,
              })}
            </p>
            <Progress aria-label={t("onboarding")} value={percentage} />
          </>
        ) : (
          <div aria-hidden="true" className="space-y-2">
            <Skeleton className="h-5 w-24" />
            <Skeleton className="h-1.5 w-full rounded-full" />
          </div>
        )}
      </div>
      <ol>
        {STUDIO_ONBOARDING_STEPS.map((step, index) => {
          const done = completed.has(step.id)
          const active =
            !progress?.finished && progress?.currentStep === step.id
          return (
            <li
              key={step.id}
              aria-current={active ? "step" : undefined}
              className="relative flex gap-3 pb-6 last:pb-0"
            >
              {index < STUDIO_ONBOARDING_STEPS.length - 1 ? (
                <span
                  aria-hidden
                  className={cn(
                    "absolute top-7 bottom-0 left-[13px] w-px bg-border",
                    done && "bg-primary"
                  )}
                />
              ) : null}
              <span
                className={cn(
                  "relative z-10 flex size-7 shrink-0 items-center justify-center rounded-full border border-border bg-sidebar text-xs font-medium text-muted-foreground tabular-nums",
                  active && "border-foreground text-foreground",
                  done && "border-primary bg-primary text-primary-foreground"
                )}
              >
                {done ? (
                  <>
                    <Check aria-hidden className="size-4" />
                    <span className="sr-only">
                      {t("onboardingStepCompletedA11y")}
                    </span>
                  </>
                ) : (
                  index + 1
                )}
              </span>
              <div className="min-w-0 space-y-1 pt-1">
                <p
                  className={cn(
                    "text-sm font-medium text-muted-foreground",
                    (active || done) && "text-foreground"
                  )}
                >
                  {t(step.labelKey)}
                </p>
                <ul className="ms-1 border-s border-border text-xs leading-relaxed text-muted-foreground">
                  {details[step.id].map((key) => (
                    <li
                      key={key}
                      className="relative py-0.5 ps-3 before:absolute before:start-0 before:top-1/2 before:w-2 before:border-t before:border-border"
                    >
                      {t(key)}
                    </li>
                  ))}
                </ul>
              </div>
            </li>
          )
        })}
      </ol>
    </aside>
  )
}
