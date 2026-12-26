"use client"
import { SegmentedField } from "@features/field-kit/fields/toggle-group"
import { useLocale } from "next-intl"
import type { FieldValues, Path } from "react-hook-form"
import { Controller, useFormContext } from "react-hook-form"
import type { SegmentedFieldProps } from "../../../types/form.field.types"

export function FieldSegmented<
  TValues extends FieldValues,
  TName extends Path<TValues>,
>({
  name,
  label,
  description,
  options,
  optionsError,
  required,
  disabled,
  hidden,
  readOnly,
  loading,
}: SegmentedFieldProps<TValues, TName>) {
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
        <SegmentedField
          name={field.name}
          ref={field.ref}
          label={label ?? name}
          description={description}
          options={options}
          locale={locale}
          value={typeof field.value === "string" ? field.value : ""}
          onValueChange={(next) => field.onChange(next ?? "")}
          onBlur={field.onBlur}
          required={required}
          disabled={disabled || isSubmitting}
          readOnly={readOnly}
          loading={loading}
          error={fieldState.error?.message || optionsError}
        />
      )}
    />
  )
}
