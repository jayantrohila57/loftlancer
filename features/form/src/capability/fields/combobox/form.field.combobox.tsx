"use client"

import { FieldKitProvider } from "@features/field-kit"
import { SearchableSelectField } from "@features/field-kit/fields/searchable-select"
import { useLocale, useTranslations } from "next-intl"
import type { FieldValues, Path } from "react-hook-form"
import { Controller, useFormContext } from "react-hook-form"
import type { ComboboxFieldProps } from "../../../types/form.field.types"

export function FieldCombobox<
  TValues extends FieldValues,
  TName extends Path<TValues>,
>({
  name,
  label,
  description,
  optionsError,
  options,
  placeholder,
  showClear = false,
  size,
  required,
  disabled,
  hidden,
  readOnly,
  loading,
}: ComboboxFieldProps<TValues, TName>) {
  const t = useTranslations("ui")
  const locale = useLocale()
  const {
    control,
    formState: { isSubmitting },
  } = useFormContext<TValues>()
  if (hidden) return null
  return (
    <FieldKitProvider
      locale={locale}
      translate={(key, fallback) =>
        key === "field.searchable.clear" ? t("clearSelection") : fallback
      }
    >
      <Controller
        name={name}
        control={control}
        render={({ field, fieldState }) => (
          <SearchableSelectField
            name={field.name}
            ref={field.ref}
            label={label ?? name}
            description={description}
            options={options}
            optionsError={optionsError}
            clearable={showClear}
            size={size}
            locale={locale}
            placeholder={placeholder ?? t("selectItem")}
            emptyMessage={t("noItems")}
            noResultsMessage={t("noItems")}
            value={
              typeof field.value === "string" && field.value
                ? field.value
                : null
            }
            onValueChange={(next) => {
              field.onChange(next ?? "")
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
    </FieldKitProvider>
  )
}
