"use client"

import { CheckboxField } from "@features/field-kit/fields/checkbox"
import { useLocale } from "next-intl"
import type { FieldValues, Path } from "react-hook-form"
import { Controller, useFormContext } from "react-hook-form"
import type { CheckboxFieldProps } from "../../../types/form.field.types"

export function FieldCheckbox<
  TValues extends FieldValues,
  TName extends Path<TValues>,
>({
  name,
  label,
  description,
  required,
  disabled,
  hidden,
  readOnly,
  loading,
  card,
}: CheckboxFieldProps<TValues, TName>) {
  const locale = useLocale()
  const {
    control,
    formState: { isSubmitting },
  } = useFormContext<TValues>()
  if (hidden) return null
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <CheckboxField
          name={field.name}
          ref={field.ref}
          label={label ?? name}
          description={description}
          value={Boolean(field.value)}
          onValueChange={field.onChange}
          onBlur={field.onBlur}
          required={required}
          disabled={disabled || isSubmitting}
          readOnly={readOnly}
          loading={loading}
          error={fieldState.error?.message}
          locale={locale}
          className={
            card ? "rounded-lg border p-3 hover:bg-accent/50" : undefined
          }
        />
      )}
    />
  )
}
