"use client"

import { useShellNavigation } from "@features/shell"
import { serviceResponseFailureMessage } from "@modules/auth"
import { securityRpc } from "@modules/security/client"
import { ShellAccountFrameSection } from "@modules/shell"
import { useQuery, useQueryClient } from "@packages/react-query"
import { Button } from "@packages/ui/components/button"
import { Card } from "@packages/ui/components/card"
import {
  Progress,
  ProgressIndicator,
  ProgressTrack,
} from "@packages/ui/components/progress"
import { Skeleton } from "@packages/ui/components/skeleton"
import { toastManager } from "@packages/ui/components/toast"
import { cn } from "@packages/ui/lib/utils"
import { Check, Circle, CircleDashed } from "lucide-react"
import { useTranslations } from "next-intl"
import { useCallback, useMemo, useState } from "react"
import type { AccountOnboardingStepId } from "../../utils/constants/account-onboarding.steps"
import { ACCOUNT_ONBOARDING_NOTIFICATIONS_ROUTE } from "../../utils/constants/account-onboarding.steps"
import type { AccountOnboardingStepView } from "../../utils/types/account-onboarding.progress.types"

const QUERY_KEY = ["accountOnboardingProgress"] as const
const STEP_ROW_COUNT = 6

const STEP_TITLE_KEYS = {
  "account.verify-email": "stepVerifyEmailTitle",
  "account.profile-identity": "stepProfileTitle",
  "account.sign-in-methods": "stepSignInMethodsTitle",
  "account.language-region": "stepLanguageRegionTitle",
  "account.appearance": "stepAppearanceTitle",
  "account.review-privacy": "stepPrivacyTitle",
} as const satisfies Record<AccountOnboardingStepId, string>

const stepCardClass =
  "flex-row flex-wrap items-center gap-2 rounded-lg px-3 py-2 shadow-none sm:flex-nowrap sm:gap-3"

function StepStatusIcon({
  state,
}: {
  readonly state: AccountOnboardingStepView["state"]
}) {
  if (state === "completed") {
    return <Check aria-hidden className="size-3.5 shrink-0 text-primary" />
  }
  if (state === "skipped") {
    return (
      <CircleDashed
        aria-hidden
        className="size-3.5 shrink-0 text-muted-foreground"
      />
    )
  }
  return (
    <Circle aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />
  )
}

function OnboardingSectionBodySkeleton() {
  return (
    <div aria-busy className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <Skeleton className="h-3 w-32" />
        <Skeleton className="h-3 w-16" />
      </div>
      <Skeleton className="h-1 w-full rounded-full" />
      <ul className="flex flex-col gap-2">
        {Array.from({ length: STEP_ROW_COUNT }, (_, index) => (
          <li key={index}>
            <Skeleton className="h-10 w-full rounded-lg" />
          </li>
        ))}
      </ul>
    </div>
  )
}

type OnboardingStepRowProps = {
  readonly step: AccountOnboardingStepView
  readonly title: string
  readonly busy: boolean
  readonly onMarkDone: () => void
  readonly onSkip: () => void
  readonly Link: ReturnType<typeof useShellNavigation>["Link"]
}

function OnboardingStepRow({
  step,
  title,
  busy,
  onMarkDone,
  onSkip,
  Link,
}: OnboardingStepRowProps) {
  const t = useTranslations("accountOnboarding")
  const isOpen = step.state === "open"

  return (
    <li>
      <Card
        className={cn(stepCardClass, busy && "pointer-events-none opacity-60")}
      >
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <StepStatusIcon state={step.state} />
          <span
            className={cn(
              "min-w-0 truncate text-sm font-medium",
              !isOpen && "text-muted-foreground"
            )}
          >
            {title}
            {step.state === "skipped" ? (
              <span className="ms-1.5 text-xs font-normal text-muted-foreground">
                {t("skippedBadgeSuffix")}
              </span>
            ) : null}
          </span>
        </div>

        <div className="flex w-full shrink-0 flex-wrap items-center justify-end gap-1 sm:w-auto">
          {isOpen ? (
            <>
              <Button
                disabled={busy}
                onClick={onMarkDone}
                size="sm"
                type="button"
                variant="outline"
              >
                {t("confirmStep")}
              </Button>
              {step.canSkip ? (
                <Button
                  disabled={busy}
                  onClick={onSkip}
                  size="sm"
                  type="button"
                  variant="ghost"
                >
                  {t("skipStep")}
                </Button>
              ) : null}
              <Button
                render={<Link href={step.href} />}
                size="sm"
                type="button"
                variant="secondary"
              >
                {t("configureStep")}
              </Button>
              {step.id === "account.review-privacy" ? (
                <Button
                  render={
                    <Link href={ACCOUNT_ONBOARDING_NOTIFICATIONS_ROUTE} />
                  }
                  size="sm"
                  type="button"
                  variant="ghost"
                >
                  {t("communicationsLink")}
                </Button>
              ) : null}
            </>
          ) : (
            <Button
              render={<Link href={step.href} />}
              size="sm"
              type="button"
              variant="ghost"
            >
              {t("viewStep")}
            </Button>
          )}
        </div>
      </Card>
    </li>
  )
}

export function AccountOnboardingGetStarted() {
  const t = useTranslations("accountOnboarding")
  const { Link } = useShellNavigation()
  const queryClient = useQueryClient()
  const [busyStep, setBusyStep] = useState<string | null>(null)

  const sectionTitle = t("title")
  const sectionDescription = t("description")

  const query = useQuery({
    queryKey: QUERY_KEY,
    queryFn: async () => {
      const result = await securityRpc.security.accountOnboarding.getProgress(
        {}
      )
      if (result.status !== "success" || !result.data) {
        throw new Error(
          serviceResponseFailureMessage(result, {
            invalid: t("loadError"),
            fallback: t("loadError"),
          })
        )
      }
      return result.data
    },
  })

  const progressPercent = useMemo(() => {
    if (!query.data) return 0
    return Math.round((query.data.resolvedCount / query.data.totalCount) * 100)
  }, [query.data])

  const runMutation = useCallback(
    async (
      label: string,
      action: () => Promise<
        Awaited<
          ReturnType<typeof securityRpc.security.accountOnboarding.getProgress>
        >
      >
    ) => {
      try {
        const result = await toastManager.promise(action(), {
          loading: label,
          success: t("saved"),
          error: t("actionError"),
        })
        if (result.status === "success" && result.data) {
          queryClient.setQueryData(QUERY_KEY, result.data)
        } else {
          await query.refetch()
        }
      } catch {
        await query.refetch()
      }
    },
    [query, queryClient, t]
  )

  if (query.isPending) {
    return (
      <ShellAccountFrameSection
        description={sectionDescription}
        title={sectionTitle}
      >
        <OnboardingSectionBodySkeleton />
      </ShellAccountFrameSection>
    )
  }

  if (query.isError || !query.data) {
    return (
      <ShellAccountFrameSection
        description={sectionDescription}
        title={sectionTitle}
      >
        <p className="text-sm text-destructive" role="alert">
          {t("loadError")}{" "}
          <button
            className="underline underline-offset-4"
            type="button"
            onClick={() => void query.refetch()}
          >
            {t("tryAgain")}
          </button>
        </p>
      </ShellAccountFrameSection>
    )
  }

  if (!query.data.visible) {
    return null
  }

  return (
    <ShellAccountFrameSection
      description={sectionDescription}
      title={sectionTitle}
    >
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
          <span>{t("progressLabel")}</span>
          <span className="tabular-nums">
            {t("progressCount", {
              resolved: query.data.resolvedCount,
              total: query.data.totalCount,
            })}
          </span>
        </div>

        <Progress
          aria-label={t("progressLabel")}
          className="gap-0"
          value={progressPercent}
        >
          <ProgressTrack className="h-1">
            <ProgressIndicator />
          </ProgressTrack>
        </Progress>

        <ul aria-label={t("stepsLabel")} className="flex flex-col gap-2">
          {query.data.steps.map((step) => {
            const titleKey = STEP_TITLE_KEYS[step.id]
            const stepBusy = busyStep === step.id
            return (
              <OnboardingStepRow
                key={step.id}
                busy={stepBusy}
                Link={Link}
                step={step}
                title={t(titleKey)}
                onMarkDone={() => {
                  setBusyStep(step.id)
                  void runMutation(t("confirmingStep"), async () => {
                    const response =
                      await securityRpc.security.accountOnboarding.completeStep(
                        {
                          stepId: step.id,
                        }
                      )
                    setBusyStep(null)
                    return response
                  })
                }}
                onSkip={() => {
                  setBusyStep(step.id)
                  void runMutation(t("skippingStep"), async () => {
                    const response =
                      await securityRpc.security.accountOnboarding.skipStep({
                        stepId: step.id,
                      })
                    setBusyStep(null)
                    return response
                  })
                }}
              />
            )
          })}
        </ul>
      </div>
    </ShellAccountFrameSection>
  )
}
