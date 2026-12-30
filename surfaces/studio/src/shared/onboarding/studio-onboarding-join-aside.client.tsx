"use client"

import { Progress } from "@packages/ui/components/progress"
import { useTranslations } from "next-intl"
import { usePathname } from "@/shared/i18n/studio.i18n"

export function StudioOnboardingJoinAside() {
  const t = useTranslations("ui")
  const finish = usePathname().endsWith("/finish")

  return (
    <aside className="shrink-0 border-b border-border px-5 py-5 sm:px-6 md:w-72 md:border-r md:border-b-0 md:py-6 lg:w-80">
      <div className="mb-6 space-y-2">
        <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
          {t("onboardingWelcomeJoin")}
        </p>
        <p className="text-sm font-medium text-foreground">
          {t("onboardingStepProgress", { current: finish ? 2 : 1, total: 2 })}
        </p>
        <Progress
          aria-label={t("onboardingWelcomeJoin")}
          value={finish ? 100 : 50}
        />
      </div>
      <ol>
        <li
          aria-current={finish ? undefined : "step"}
          className="relative flex gap-3"
        >
          <span className="relative z-10 flex size-7 shrink-0 items-center justify-center rounded-full border border-foreground bg-sidebar text-xs font-medium text-foreground tabular-nums">
            {t("onboardingJoinStepNumber")}
          </span>
          <div className="min-w-0 space-y-1 pt-1">
            <p className="text-sm font-medium text-foreground">
              {t("onboardingJoinStep")}
            </p>
            <p className="text-xs leading-relaxed text-muted-foreground">
              {t("onboardingJoinStepDescription")}
            </p>
            <ul className="ms-1 border-s border-border text-xs leading-relaxed text-muted-foreground">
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
          className="relative mt-5 flex gap-3"
        >
          <span className="flex size-7 shrink-0 items-center justify-center rounded-full border border-foreground bg-sidebar text-xs font-medium">
            {2}
          </span>
          <div className="pt-1">
            <p className="text-sm font-medium">{t("joinFinishAction")}</p>
            <p className="text-xs text-muted-foreground">
              {t("joinFinishTitle")}
            </p>
          </div>
        </li>
      </ol>
    </aside>
  )
}
