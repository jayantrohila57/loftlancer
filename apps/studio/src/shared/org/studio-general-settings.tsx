"use client"

import { FormKit } from "@features/form-kit"
import { authClient } from "@packages/better-auth/client"
import { Input } from "@packages/ui/components/input"
import { Label } from "@packages/ui/components/label"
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
        {({ register, watch, setValue, formState }) => {
          const { errors, isSubmitting } = formState
          const [name, slug, logo] = watch(["name", "slug", "logo"])
          return (
            <>
              <div className="flex flex-col gap-2">
                <Label htmlFor="org-name">{t("organizationName")}</Label>
                <Input
                  {...register("name")}
                  id="org-name"
                  maxLength={100}
                  disabled={!canEdit || isSubmitting}
                  aria-invalid={Boolean(errors.name) || undefined}
                  aria-describedby={errors.name ? "org-name-error" : undefined}
                />
                {errors.name?.message ? (
                  <p
                    id="org-name-error"
                    role="alert"
                    className="text-sm text-destructive"
                  >
                    {errors.name.message}
                  </p>
                ) : null}
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="org-slug">{t("organizationSlug")}</Label>
                <p
                  id="org-slug-description"
                  className="text-sm text-muted-foreground"
                >
                  {t("organizationSlugFieldDescription")}
                </p>
                <Input
                  {...register("slug")}
                  id="org-slug"
                  maxLength={STUDIO_ORG_SLUG_MAX_LENGTH}
                  value={slug}
                  onChange={(event) => {
                    setValue("slug", event.target.value.toLowerCase(), {
                      shouldDirty: true,
                      shouldValidate: formState.isSubmitted,
                    })
                  }}
                  disabled={!canEdit || isSubmitting}
                  aria-invalid={Boolean(errors.slug) || undefined}
                  aria-describedby={
                    errors.slug
                      ? "org-slug-description org-slug-error"
                      : "org-slug-description"
                  }
                />
                {errors.slug?.message ? (
                  <p
                    id="org-slug-error"
                    role="alert"
                    className="text-sm text-destructive"
                  >
                    {errors.slug.message}
                  </p>
                ) : null}
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="org-logo">
                  {t("organizationLogoUrlFallback")}
                </Label>
                <p
                  id="org-logo-description"
                  className="text-sm text-muted-foreground"
                >
                  {t("organizationLogoFieldDescription")}
                </p>
                <Input
                  {...register("logo")}
                  id="org-logo"
                  type="url"
                  disabled={!canEdit || isSubmitting}
                  aria-invalid={Boolean(errors.logo) || undefined}
                  aria-describedby={
                    errors.logo
                      ? "org-logo-description org-logo-error"
                      : "org-logo-description"
                  }
                />
                {errors.logo?.message ? (
                  <p
                    id="org-logo-error"
                    role="alert"
                    className="text-sm text-destructive"
                  >
                    {errors.logo.message}
                  </p>
                ) : null}
              </div>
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
