"use client"
import { AppearanceScalePluginField } from "@features/field-kit/plugins/appearance-scale"
import { useLocale } from "next-intl"
import type { FieldValues, Path } from "react-hook-form"
import { Controller, useFormContext } from "react-hook-form"
import type { AppearanceScaleFieldProps } from "../../../types/form.field.types"

export function FieldAppearanceScale<
  TValues extends FieldValues,
  TName extends Path<TValues>,
>({
  name,
  label,
  disabled,
  hidden,
  ...props
}: AppearanceScaleFieldProps<TValues, TName>) {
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
        <AppearanceScalePluginField
          {...props}
          name={field.name}
          label={label ?? name}
          locale={locale}
          disabled={disabled || isSubmitting}
          error={fieldState.error?.message}
          ref={field.ref}
          value={typeof field.value === "string" ? field.value : ""}
          onValueChange={field.onChange}
          onBlur={field.onBlur}
        />
      )}
    />
  )
}
