"use client"
import { RadioField } from "@features/field-kit/fields/radio"
import { useLocale } from "next-intl"
import type { FieldValues, Path } from "react-hook-form"
import { Controller, useFormContext } from "react-hook-form"
import type { RadioGroupFieldProps } from "../../../types/form.field.types"

export function FieldRadioGroup<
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
  card,
}: RadioGroupFieldProps<TValues, TName>) {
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
        <RadioField
          name={field.name}
          ref={field.ref}
          label={label ?? name}
          description={description}
          options={options}
          appearance={card ? "card" : "plain"}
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
