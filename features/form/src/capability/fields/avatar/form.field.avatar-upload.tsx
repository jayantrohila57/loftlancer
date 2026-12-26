"use client"

import { FieldKitProvider } from "@features/field-kit"
import { avatarUploadPlugin } from "@features/field-kit/plugins/avatar-upload"
import { useLocale, useTranslations } from "next-intl"
import type { FieldValues, Path } from "react-hook-form"
import { Controller, useFormContext } from "react-hook-form"
import type { AvatarUploadFieldProps } from "../../../types/form.field.types"

/** Compatibility binding only. Loftlancer's custom plugin owns rendering and upload interaction. */
export function FieldAvatarUpload<
  TValues extends FieldValues,
  TName extends Path<TValues>,
>({
  name,
  label,
  heading,
  disabled,
  ...props
}: AvatarUploadFieldProps<TValues, TName>) {
  const t = useTranslations("ui")
  const locale = useLocale()
  const {
    control,
    formState: { isSubmitting },
  } = useFormContext<TValues>()
  const messages: Record<string, string> = {
    "uploader.avatarPreview": t("avatarPreview"),
    "uploader.changeImage": t("changeImage"),
    "uploader.uploadImage": t("uploadImage"),
    "uploader.upload": t("upload"),
    "uploader.removeProfilePicture": t("removeProfilePicture"),
    "uploader.uploadingImage": t("uploadingImage"),
  }
  return (
    <FieldKitProvider
      locale={locale}
      translate={(key, fallback) => messages[key] ?? fallback}
    >
      <Controller
        control={control}
        name={name}
        render={({ field, fieldState }) => (
          <avatarUploadPlugin.Component
            {...props}
            name={field.name}
            label={label ?? heading ?? t("uploadImage")}
            value={typeof field.value === "string" ? field.value : ""}
            onValueChange={field.onChange}
            onBlur={field.onBlur}
            ref={field.ref}
            error={fieldState.error?.message}
            disabled={disabled || isSubmitting}
          />
        )}
      />
    </FieldKitProvider>
  )
}
