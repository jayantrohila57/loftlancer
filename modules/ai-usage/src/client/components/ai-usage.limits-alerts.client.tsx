"use client"

import { FieldKit } from "@features/form"
import { FormKit } from "@features/form-kit"
import {
  useOrgSessionActiveId,
  useOrgSessionActiveIdPending,
} from "@modules/org"
import { Button } from "@packages/ui/components/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@packages/ui/components/empty"
import { Input } from "@packages/ui/components/input"
import { Skeleton } from "@packages/ui/components/skeleton"
import { Switch } from "@packages/ui/components/switch"
import { toastManager } from "@packages/ui/components/toast"
import { Bell, Sparkles } from "lucide-react"
import { useTranslations } from "next-intl"
import { useCallback, useRef, useState } from "react"
import { z } from "zod"

import { useAiUsageApi } from "../hooks/ai-usage.api"

const toggleSchema = z.object({ enabled: z.boolean() })

function ThresholdRow({
  description,
  disabled,
  enabled,
  label,
  onToggle,
  readOnly,
  title,
}: {
  readonly description: string
  readonly disabled?: boolean
  readonly enabled: boolean
  readonly label: string
  readonly onToggle?: (enabled: boolean) => void
  readonly readOnly?: boolean
  readonly title: string
}) {
  return (
    <div className="flex flex-wrap items-start gap-3 border-b pb-5 last:border-b-0">
      <div className="min-w-0 flex-1 space-y-1">
        <p className="font-medium">{title}</p>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      <div className="w-auto shrink-0">
        {readOnly ? (
          <Switch checked={enabled} disabled aria-label={label} />
        ) : (
          <FieldKit
            schema={toggleSchema}
            values={{ enabled }}
            onValuesChange={(next) => {
              if (typeof next.enabled !== "boolean" || next.enabled === enabled)
                return
              onToggle?.(next.enabled)
            }}
          >
            <FieldKit.Field
              type="switch"
              name="enabled"
              label={label}
              disabled={disabled}
            />
          </FieldKit>
        )}
      </div>
    </div>
  )
}

function AiUsageLimitsSkeleton() {
  return (
    <div className="flex flex-col gap-3">
      <Skeleton className="h-4 w-full max-w-lg" />
      <Skeleton className="h-16 w-full" />
      <Skeleton className="h-16 w-full" />
    </div>
  )
}

export function AiUsageLimitsAlertsScreen() {
  const t = useTranslations("ui")
  const orgResolving = useOrgSessionActiveIdPending()
  const organizationId = useOrgSessionActiveId()
  const limits = useAiUsageApi.useLimitsAlerts(organizationId)
  const update = useAiUsageApi.useLimitsAlertsUpdate(organizationId)
  const [busy, setBusy] = useState(false)
  const [capDraft, setCapDraft] = useState<string>("")
  const explicitCapSubmit = useRef(false)

  const persist = useCallback(
    async (
      patch: Parameters<typeof update.mutateAsync>[0],
      errorPresentation: "toast" | "form" = "toast"
    ) => {
      setBusy(true)
      try {
        if (errorPresentation === "form") {
          await update.mutateAsync(patch)
          toastManager.add({ title: t("aiUsageLimitsSaved"), type: "success" })
          return
        }
        await toastManager.promise(update.mutateAsync(patch), {
          loading: t("aiUsageLimitsSaving"),
          success: t("aiUsageLimitsSaved"),
          error: (error) =>
            error instanceof Error
              ? error.message
              : t("aiUsageLimitsSaveError"),
        })
      } catch (error) {
        if (errorPresentation === "form") throw error
        /* Toast reports failure for standalone switches. */
      } finally {
        setBusy(false)
      }
    },
    [t, update]
  )

  if (orgResolving) return <AiUsageLimitsSkeleton />

  if (!organizationId) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Sparkles />
          </EmptyMedia>
          <EmptyTitle>{t("aiUsageNoActiveOrgTitle")}</EmptyTitle>
          <EmptyDescription>
            {t("aiUsageNoActiveOrgDescription")}
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }

  if (limits.isPending) return <AiUsageLimitsSkeleton />

  if (limits.isError || !limits.data) {
    return (
      <p className="text-sm text-muted-foreground" role="status">
        {t("aiUsageLimitsLoadError")}
      </p>
    )
  }

  const data = limits.data
  const readOnly = !data.isOrgOwner
  const deliveryNote = data.emailDeliveryAvailable
    ? t("aiUsageLimitsEmailDeliveryOn")
    : t("aiUsageLimitsEmailDeliveryOff")
  const capValue =
    capDraft ||
    (data.monthlySpendCapCredits !== null
      ? String(data.monthlySpendCapCredits)
      : "100")

  return (
    <div className="flex flex-col gap-6">
      <p className="text-sm text-muted-foreground" role="status">
        {t("aiUsageLimitsAlertsDescription")}
      </p>
      <p className="text-sm text-muted-foreground" role="status">
        {deliveryNote}
      </p>
      {readOnly ? (
        <p className="text-sm text-muted-foreground" role="status">
          {t("aiUsageLimitsReadOnlyMember")}
        </p>
      ) : null}

      <ThresholdRow
        title={data.presetLabels.lowBalance}
        description={t("aiUsageLimitsLowBalanceHelp")}
        enabled={data.alertLowBalanceEnabled}
        label={t("aiUsageLimitsLowBalanceLabel")}
        readOnly={readOnly}
        disabled={busy || update.isPending}
        onToggle={(enabled) =>
          void persist({ alertLowBalanceEnabled: enabled })
        }
      />
      <ThresholdRow
        title={data.presetLabels.veryLowBalance}
        description={t("aiUsageLimitsVeryLowBalanceHelp")}
        enabled={data.alertVeryLowBalanceEnabled}
        label={t("aiUsageLimitsVeryLowBalanceLabel")}
        readOnly={readOnly}
        disabled={busy || update.isPending}
        onToggle={(enabled) =>
          void persist({ alertVeryLowBalanceEnabled: enabled })
        }
      />
      <ThresholdRow
        title={data.presetLabels.depleted}
        description={t("aiUsageLimitsDepletedHelp")}
        enabled={data.alertDepletedEnabled}
        label={t("aiUsageLimitsDepletedLabel")}
        readOnly={readOnly}
        disabled={busy || update.isPending}
        onToggle={(enabled) => void persist({ alertDepletedEnabled: enabled })}
      />

      <div className="space-y-3 rounded-lg border p-4">
        <div className="flex items-center gap-2">
          <Bell className="size-4 text-muted-foreground" aria-hidden />
          <p className="font-medium">{t("aiUsageLimitsMonthlyCapTitle")}</p>
        </div>
        <p className="text-sm text-muted-foreground">
          {t("aiUsageLimitsMonthlyCapDescription")}
        </p>
        <ThresholdRow
          title={t("aiUsageLimitsMonthlyCapToggle")}
          description={t("aiUsageLimitsMonthlyCapToggleHelp")}
          enabled={data.monthlySpendCapEnabled}
          label={t("aiUsageLimitsMonthlyCapToggle")}
          readOnly={readOnly}
          disabled={busy || update.isPending}
          onToggle={(enabled) =>
            void persist({
              monthlySpendCapEnabled: enabled,
              monthlySpendCapCredits: enabled
                ? Number.parseInt(capValue, 10) || 100
                : null,
            })
          }
        />
        {data.monthlySpendCapEnabled ? (
          <FormKit
            key={`${organizationId}:${data.monthlySpendCapCredits ?? "none"}`}
            schema={z.object({
              cap: z.string().refine(
                (value) => {
                  const cap = Number.parseInt(value, 10)
                  return Number.isFinite(cap) && cap >= 1
                },
                { message: t("aiUsageLimitsMonthlyCapCreditsHelp") }
              ),
            })}
            defaultValues={{ cap: capValue }}
            isPending={busy || update.isPending}
            fallbackError={t("aiUsageLimitsSaveError")}
            mapServerError={(error) => ({
              form:
                error instanceof Error
                  ? error.message
                  : t("aiUsageLimitsSaveError"),
            })}
            onSubmitCapture={(event) => {
              // Saving an organization spend cap requires the explicit Save
              // action; entering a value alone must not persist it.
              if (!explicitCapSubmit.current) {
                event.preventDefault()
                event.stopPropagation()
              }
              explicitCapSubmit.current = false
            }}
            onKeyDown={(event) => {
              if (
                event.key === "Enter" &&
                event.target instanceof HTMLInputElement
              ) {
                event.preventDefault()
              }
            }}
            onSubmit={async ({ cap: value }) => {
              if (readOnly || busy || update.isPending) return
              const cap = Number.parseInt(value, 10)
              if (!Number.isFinite(cap) || cap < 1) return
              await persist(
                {
                  monthlySpendCapEnabled: true,
                  monthlySpendCapCredits: cap,
                },
                "form"
              )
            }}
            className="space-y-2"
          >
            {({ control, formState }) => (
              <>
                <label className="text-sm font-medium" htmlFor="ai-monthly-cap">
                  {t("aiUsageLimitsMonthlyCapCredits")}
                </label>
                <FormKit.Field
                  control={control}
                  name="cap"
                  render={({ field, fieldState }) => (
                    <>
                      <Input
                        {...field}
                        id="ai-monthly-cap"
                        type="number"
                        min={1}
                        disabled={
                          readOnly ||
                          busy ||
                          update.isPending ||
                          formState.isSubmitting
                        }
                        aria-invalid={fieldState.invalid || undefined}
                        aria-describedby={
                          fieldState.error?.message
                            ? "ai-monthly-cap-help ai-monthly-cap-error"
                            : "ai-monthly-cap-help"
                        }
                        onChange={(event) => {
                          const value = event.target.value
                          setCapDraft(value)
                          field.onChange(
                            value ||
                              (data.monthlySpendCapCredits !== null
                                ? String(data.monthlySpendCapCredits)
                                : "100")
                          )
                        }}
                      />
                      {fieldState.error?.message ? (
                        <p
                          id="ai-monthly-cap-error"
                          className="text-sm text-destructive"
                          role="alert"
                        >
                          {fieldState.error.message}
                        </p>
                      ) : null}
                    </>
                  )}
                />
                <p
                  id="ai-monthly-cap-help"
                  className="text-sm text-muted-foreground"
                >
                  {t("aiUsageLimitsMonthlyCapCreditsHelp")}
                </p>
                {!readOnly ? (
                  <Button
                    type="button"
                    loading={busy || update.isPending || formState.isSubmitting}
                    onClick={(event) => {
                      if (
                        !event.currentTarget.form ||
                        readOnly ||
                        busy ||
                        update.isPending ||
                        formState.isSubmitting
                      )
                        return
                      explicitCapSubmit.current = true
                      try {
                        event.currentTarget.form.requestSubmit()
                      } finally {
                        explicitCapSubmit.current = false
                      }
                    }}
                  >
                    {t("submit")}
                  </Button>
                ) : null}
              </>
            )}
          </FormKit>
        ) : null}
      </div>
    </div>
  )
}
