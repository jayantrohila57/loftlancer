"use client"

import { TextField } from "@features/field-kit/fields/text"
import { slugPlugin } from "@features/field-kit/plugins/slug"
import { FormKit } from "@features/form-kit"
import { authClient } from "@packages/better-auth/client"
import { toastManager } from "@packages/ui/components/toast"
import { useLocale, useTranslations } from "next-intl"
import { z } from "zod"
import {
  STUDIO_ORG_SLUG_MAX_LENGTH,
  STUDIO_ORG_SLUG_PATTERN,
} from "@/shared/org/studio-org.constants"
import {
  isReservedStudioOrgSlug,
  studioAbsolutePath,
  studioSettingsPath,
} from "@/shared/org/studio-org.paths"

export function StudioGeneralSettings({
  currentSlug,
  initialName,
  initialLogo,
  organizationId,
  canEdit,
}: {
  readonly currentSlug: string
  readonly initialName: string
  readonly initialLogo: string | null
  readonly organizationId: string
  readonly canEdit: boolean
}) {
  const t = useTranslations("ui")
  const locale = useLocale()
  const invalidIdentity = t("organizationSlugInvalid")
  const schema = z.object({
    name: z.string().trim().min(2, invalidIdentity).max(100, invalidIdentity),
    slug: z
      .string()
      .trim()
      .toLowerCase()
      .regex(STUDIO_ORG_SLUG_PATTERN, invalidIdentity)
      .max(STUDIO_ORG_SLUG_MAX_LENGTH, invalidIdentity)
      .refine((value) => !isReservedStudioOrgSlug(value), invalidIdentity),
    logo: z
      .string()
      .trim()
      .refine(
        (value) =>
          !value ||
          (URL.canParse(value) && new URL(value).protocol === "https:"),
        t("organizationLogoInvalidUrl")
      ),
  })

  async function saveIdentity({ name, slug, logo }: z.output<typeof schema>) {
    if (!canEdit || !organizationId) return
    const result = await authClient.organization.update({
      organizationId,
      data: { name, slug, logo: logo || null },
    })
    if (result.error) {
      throw new Error(
        result.error.message || t("organizationSettingsSaveError")
      )
    }
    toastManager.add({ type: "success", title: t("organizationSettingsSaved") })
    window.location.assign(
      studioAbsolutePath(locale, studioSettingsPath(slug, "/general"))
    )
  }

  return (
    <div className="flex flex-col gap-10">
      <FormKit
        className="flex max-w-lg flex-col gap-4"
        lang={locale}
        schema={schema}
        defaultValues={{
          name: initialName,
          slug: currentSlug,
          logo: initialLogo ?? "",
        }}
        fallbackError={t("organizationSettingsSaveError")}
        mapServerError={(error) => ({
          form:
            error instanceof Error
              ? error.message
              : t("organizationSettingsSaveError"),
        })}
        onSubmit={saveIdentity}
      >
        {({ control, watch, setValue, formState }) => {
          const { isSubmitting } = formState
          const [name, slug, logo] = watch(["name", "slug", "logo"])
          return (
            <>
              <FormKit.Field
                control={control}
                name="name"
                render={({ field, fieldState }) => (
                  <TextField
                    {...FormKit.bindField(
                      { field, fieldState },
                      !canEdit || isSubmitting
                    )}
                    id="org-name"
                    label={t("organizationName")}
                    maxLength={100}
                  />
                )}
              />
              <FormKit.Field
                control={control}
                name="slug"
                render={({ field, fieldState }) => (
                  <slugPlugin.Component
                    {...FormKit.bindField(
                      { field, fieldState },
                      !canEdit || isSubmitting
                    )}
                    id="org-slug"
                    label={t("organizationSlug")}
                    description={t("organizationSlugFieldDescription")}
                    maxLength={STUDIO_ORG_SLUG_MAX_LENGTH}
                    normalizeOnBlur={false}
                    onValueChange={(next) =>
                      setValue("slug", next.toLowerCase(), {
                        shouldDirty: true,
                        shouldValidate: formState.isSubmitted,
                      })
                    }
                  />
                )}
              />
              <FormKit.Field
                control={control}
                name="logo"
                render={({ field, fieldState }) => (
                  <TextField
                    {...FormKit.bindField(
                      { field, fieldState },
                      !canEdit || isSubmitting
                    )}
                    id="org-logo"
                    label={t("organizationLogoUrlFallback")}
                    description={t("organizationLogoFieldDescription")}
                    type="url"
                  />
                )}
              />
              {canEdit ? (
                <div>
                  <FormKit.Submit
                    pendingChildren={t("organizationSettingsSaving")}
                    disabled={
                      name.trim() === initialName &&
                      slug.trim() === currentSlug &&
                      logo.trim() === (initialLogo ?? "")
                    }
                  >
                    {t("submit")}
                  </FormKit.Submit>
                </div>
              ) : null}
            </>
          )
        }}
      </FormKit>
    </div>
  )
}
