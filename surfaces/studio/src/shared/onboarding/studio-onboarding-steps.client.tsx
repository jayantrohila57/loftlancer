"use client"

import { Progress } from "@packages/ui/components/progress"
import { Skeleton } from "@packages/ui/components/skeleton"
import { cn } from "@packages/ui/lib/utils"
import { Check } from "lucide-react"
import { useTranslations } from "next-intl"
import { usePathname } from "@/shared/i18n/studio.i18n"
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
  const pathname = usePathname()
  const viewedStep =
    STUDIO_ONBOARDING_STEPS.find((step) => pathname.startsWith(step.path))
      ?.id ?? progress?.currentStep
  const currentIndex = progress
    ? STUDIO_ONBOARDING_STEPS.findIndex((step) => step.id === viewedStep)
    : -1
  const percentage = Math.round(
    (completed.size / STUDIO_ONBOARDING_STEPS.length) * 100
  )

  return (
    <aside className="shrink-0 px-5 pt-3 pb-2 sm:px-6 md:max-h-none md:w-64 md:overflow-y-auto md:py-7 lg:w-72">
      <div className="mb-3 space-y-1 md:mb-5 md:space-y-2">
        <p className="sr-only text-xs font-medium tracking-wide text-muted-foreground uppercase md:not-sr-only">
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
            <Progress
              aria-label={t("onboarding")}
              aria-valuetext={t("onboardingProgressCompleted", {
                completed: completed.size,
                total: STUDIO_ONBOARDING_STEPS.length,
              })}
              value={percentage}
            />
          </>
        ) : (
          <div aria-hidden="true" className="space-y-2">
            <Skeleton className="h-5 w-24" />
            <Skeleton className="h-1.5 w-full rounded-full" />
          </div>
        )}
      </div>
      <ol className="grid grid-cols-3 gap-2 md:block">
        {STUDIO_ONBOARDING_STEPS.map((step, index) => {
          const done = completed.has(step.id)
          const active = !progress?.finished && viewedStep === step.id
          return (
            <li
              key={step.id}
              aria-current={active ? "step" : undefined}
              className="relative flex min-w-0 gap-1.5 max-[359px]:flex-col md:gap-3 md:pb-5 md:last:pb-0"
            >
              {index < STUDIO_ONBOARDING_STEPS.length - 1 ? (
                <span
                  aria-hidden
                  className={cn(
                    "absolute top-7 bottom-0 left-[13px] hidden w-px bg-border md:block",
                    done && "bg-primary"
                  )}
                />
              ) : null}
              <span
                className={cn(
                  "relative z-10 flex size-5 shrink-0 items-center justify-center rounded-full border border-border bg-background text-xs font-medium text-muted-foreground tabular-nums md:size-7",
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
              <div className="min-w-0 space-y-1 pt-0.5 md:pt-1">
                <p
                  className={cn(
                    "min-w-0 text-xs font-medium break-words text-muted-foreground md:text-sm",
                    (active || done) && "text-foreground"
                  )}
                >
                  {t(step.labelKey)}
                </p>
                <ul className="sr-only ms-1 border-s border-border text-xs leading-relaxed text-muted-foreground md:not-sr-only">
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
