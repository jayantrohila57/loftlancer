"use client"
import type { GeoValue } from "@features/field-kit/plugins/address-map"
import { addressMapPlugin } from "@features/field-kit/plugins/address-map"
import { useLocale, useTranslations } from "next-intl"
import type { FieldValues, Path } from "react-hook-form"
import { Controller, useFormContext } from "react-hook-form"
import type { AddressMapFieldProps } from "../../../types/form.field.types"

export function FieldAddressMap<
  TValues extends FieldValues,
  TName extends Path<TValues>,
>({
  name,
  label,
  description,
  disabled,
  hidden,
  ...props
}: AddressMapFieldProps<TValues, TName>) {
  const t = useTranslations("ui")
  const locale = useLocale()
  const {
    control,
    formState: { isSubmitting },
  } = useFormContext<TValues>()
  if (hidden) return null
  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => (
        <addressMapPlugin.Component
          {...props}
          name={field.name}
          label={label ?? name}
          description={
            description ?? t("organizationAddressMapFieldDescription")
          }
          mapLabel={t("organizationAddressMapAriaLabel")}
          privacyHint={t("mapPrivacy")}
          value={(field.value as GeoValue) ?? null}
          onValueChange={field.onChange}
          onBlur={field.onBlur}
          ref={field.ref}
          disabled={disabled || isSubmitting}
          locale={locale}
          error={fieldState.error?.message}
        />
      )}
    />
  )
}
