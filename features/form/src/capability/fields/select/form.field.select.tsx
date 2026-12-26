"use client"

import { SelectField } from "@features/field-kit/fields/select"
import { useLocale, useTranslations } from "next-intl"
import type { FieldValues, Path } from "react-hook-form"
import { Controller, useFormContext } from "react-hook-form"
import type { SelectFieldProps } from "../../../types/form.field.types"

export function FieldSelect<
  TValues extends FieldValues,
  TName extends Path<TValues>,
>({
  name,
  label,
  description,
  optionsError,
  placeholder,
  options,
  size,
  alignItemWithTrigger,
  required,
  disabled,
  hidden,
  readOnly,
  loading,
}: SelectFieldProps<TValues, TName>) {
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
        <SelectField
          name={field.name}
          ref={field.ref}
          label={label ?? name}
          description={description}
          options={options}
          optionsError={optionsError}
          size={size}
          alignItemWithTrigger={alignItemWithTrigger}
          locale={locale}
          placeholder={placeholder ?? t("select")}
          emptyMessage={t("noItems")}
          value={field.value ?? null}
          onValueChange={(next) => {
            field.onChange(next)
            field.onBlur()
          }}
          onBlur={field.onBlur}
          required={required}
          disabled={disabled || isSubmitting}
          readOnly={readOnly}
          loading={loading}
          error={fieldState.error?.message}
        />
      )}
    />
  )
}
