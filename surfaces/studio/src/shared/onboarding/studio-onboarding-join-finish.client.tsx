"use client"
import { RadioField } from "@features/field-kit/fields/radio"
import { FormKit } from "@features/form-kit"
import { useLocale, useTranslations } from "next-intl"
import { z } from "zod"
import {
  studioAbsolutePath,
  studioOrgPath,
} from "@/shared/org/studio-org.paths"
import { completeJoinOnboarding } from "./studio-onboarding.actions.server"
import { useStudioOnboardingPlanSelection } from "./studio-onboarding-plan-selection.client"

export function StudioOnboardingJoinFinish({
  organizations,
}: {
  organizations: readonly { id: string; name: string; slug: string }[]
}) {
  const t = useTranslations("ui")
  const locale = useLocale()
  const { pending, setPending } = useStudioOnboardingPlanSelection()
  const schema = z.object({
    organization: z
      .string()
      .refine(
        (id) => organizations.some((organization) => organization.id === id),
        t("operationFailed")
      ),
  })

  return (
    <FormKit
      id="join-onboarding-finish"
      className="flex min-h-0 w-full max-w-2xl flex-1 flex-col"
      lang={locale}
      schema={schema}
      defaultValues={{ organization: organizations[0]?.id ?? "" }}
      fallbackError={t("operationFailed")}
      isPending={pending}
      mapServerError={() => ({ form: t("operationFailed") })}
      onSubmit={async ({ organization }) => {
        if (pending) return
        setPending(true)
        try {
          const result = await completeJoinOnboarding(locale, organization)
          window.location.replace(
            studioAbsolutePath(locale, studioOrgPath(result.slug))
          )
        } catch {
          setPending(false)
          throw new Error(t("operationFailed"))
        }
      }}
    >
      {({ register, control, watch, formState }) => (
        <>
          <div className="space-y-2">
            <h2 className="text-base font-semibold">
              {organizations.length === 1
                ? t("joinFinishSingleTitle")
                : t("joinFinishTitle")}
            </h2>
            <p className="text-sm text-muted-foreground">
              {organizations.length === 1
                ? t("joinFinishSingleDescription")
                : t("joinFinishDescription")}
            </p>
          </div>
          {organizations.length === 1 ? (
            <div className="mt-4 text-sm font-medium">
              <input type="hidden" {...register("organization")} />
              {organizations[0]?.name}
            </div>
          ) : (
            <FormKit.Field
              name="organization"
              control={control}
              render={({ field, fieldState }) => (
                <RadioField
                  {...FormKit.bindField(
                    { field, fieldState },
                    formState.isSubmitting
                  )}
                  onValueChange={(next) => field.onChange(next ?? "")}
                  label={t("joinFinishTitle")}
                  hideLabel
                  appearance="plain"
                  className="mt-4 [&_[data-slot=field-item]]:w-full [&_[data-slot=field-label]]:items-start [&_[data-slot=field-label]]:justify-start"
                  options={organizations.map((org) => ({
                    value: org.id,
                    label: org.name,
                  }))}
                />
              )}
            />
          )}
          <input
            type="hidden"
            name="selectedOrganization"
            value={watch("organization")}
          />
          {organizations.length === 1 &&
          formState.errors.organization?.message ? (
            <p
              id="join-organization-error"
              role="alert"
              className="text-sm text-destructive"
            >
              {formState.errors.organization.message}
            </p>
          ) : null}
        </>
      )}
    </FormKit>
  )
}
