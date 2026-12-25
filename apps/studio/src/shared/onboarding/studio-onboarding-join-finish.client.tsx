"use client"
import { FormKit } from "@features/form-kit"
import { useLocale, useTranslations } from "next-intl"
import { z } from "zod"
import {
  studioAbsolutePath,
  studioOrgPath,
} from "@/shared/org/studio-org.paths"
import { completeJoinOnboarding } from "./studio-onboarding.actions.server"

export function StudioOnboardingJoinFinish({
  organizations,
}: {
  organizations: readonly { id: string; name: string; slug: string }[]
}) {
  const t = useTranslations("ui")
  const locale = useLocale()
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
      className="flex min-h-0 flex-1 flex-col"
      lang={locale}
      schema={schema}
      defaultValues={{ organization: organizations[0]?.id ?? "" }}
      fallbackError={t("operationFailed")}
      onSubmit={async ({ organization }) => {
        const result = await completeJoinOnboarding(locale, organization)
        window.location.replace(
          studioAbsolutePath(locale, studioOrgPath(result.slug))
        )
      }}
    >
      {({ register, watch, formState }) => (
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
            <div className="mt-5 rounded-lg border p-4 text-sm font-medium">
              <input type="hidden" {...register("organization")} />
              {organizations[0]?.name}
            </div>
          ) : (
            <fieldset className="mt-5 space-y-2">
              <legend className="sr-only">{t("joinFinishTitle")}</legend>
              {organizations.map((org) => (
                <label
                  key={org.id}
                  className="flex items-center gap-3 rounded-lg border p-4"
                >
                  <input
                    type="radio"
                    {...register("organization")}
                    value={org.id}
                    disabled={formState.isSubmitting}
                    aria-invalid={
                      Boolean(formState.errors.organization) || undefined
                    }
                    aria-describedby={
                      formState.errors.organization
                        ? "join-organization-error"
                        : undefined
                    }
                  />
                  <span>{org.name}</span>
                </label>
              ))}
            </fieldset>
          )}
          <input
            type="hidden"
            name="selectedOrganization"
            value={watch("organization")}
          />
          {formState.errors.organization?.message ? (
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
