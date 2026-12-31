"use client"

import { Progress } from "@packages/ui/components/progress"
import { Check } from "lucide-react"
import { useTranslations } from "next-intl"
import { usePathname } from "@/shared/i18n/studio.i18n"

export function StudioOnboardingJoinAside() {
  const t = useTranslations("ui")
  const finish = usePathname().endsWith("/finish")

  return (
    <aside className="shrink-0 px-5 pt-3 pb-2 sm:px-6 md:max-h-none md:w-64 md:overflow-y-auto md:py-7 lg:w-72">
      <div className="mb-3 space-y-1 md:mb-5 md:space-y-2">
        <p className="sr-only text-xs font-medium tracking-wide text-muted-foreground uppercase md:not-sr-only">
          {t("onboardingWelcomeJoin")}
        </p>
        <p className="text-sm font-medium text-foreground">
          {t("onboardingStepProgress", { current: finish ? 2 : 1, total: 2 })}
        </p>
        <Progress
          aria-label={t("onboardingWelcomeJoin")}
          aria-valuetext={t("onboardingProgressCompleted", {
            completed: finish ? 1 : 0,
            total: 2,
          })}
          value={finish ? 50 : 0}
        />
      </div>
      <ol className="grid grid-cols-2 gap-3 md:block">
        <li
          aria-current={finish ? undefined : "step"}
          className="relative flex gap-2 md:gap-3"
        >
          <span className="relative z-10 flex size-5 shrink-0 items-center justify-center rounded-full border border-foreground bg-background text-xs font-medium text-foreground tabular-nums md:size-7">
            {finish ? (
              <>
                <Check aria-hidden className="size-3.5" />
                <span className="sr-only">
                  {t("onboardingStepCompletedA11y")}
                </span>
              </>
            ) : (
              t("onboardingJoinStepNumber")
            )}
          </span>
          <div className="min-w-0 space-y-1 pt-0.5 md:pt-1">
            <p className="text-xs font-medium text-foreground md:text-sm">
              {t("onboardingJoinStep")}
            </p>
            <p className="sr-only text-xs leading-relaxed text-muted-foreground md:not-sr-only">
              {t("onboardingJoinStepDescription")}
            </p>
            <ul className="sr-only ms-1 border-s border-border text-xs leading-relaxed text-muted-foreground md:not-sr-only">
              <li className="relative py-0.5 ps-3 before:absolute before:start-0 before:top-1/2 before:w-2 before:border-t before:border-border">
                {t("onboardingJoinDetailReview")}
              </li>
              <li className="relative py-0.5 ps-3 before:absolute before:start-0 before:top-1/2 before:w-2 before:border-t before:border-border">
                {t("onboardingJoinDetailRequestAccess")}
              </li>
            </ul>
          </div>
        </li>
        <li
          aria-current={finish ? "step" : undefined}
          className="relative flex gap-2 md:mt-5 md:gap-3"
        >
          <span className="flex size-5 shrink-0 items-center justify-center rounded-full border border-foreground bg-background text-xs font-medium md:size-7">
            {2}
          </span>
          <div className="pt-0.5 md:pt-1">
            <p className="text-xs font-medium md:text-sm">
              {t("joinFinishAction")}
            </p>
            <p className="sr-only text-xs text-muted-foreground md:not-sr-only">
              {t("joinFinishTitle")}
            </p>
          </div>
        </li>
      </ol>
    </aside>
  )
}
