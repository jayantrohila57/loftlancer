"use client"

import { TextareaField } from "@features/field-kit/fields/textarea"
import { useLocale, useTranslations } from "next-intl"
import type { FieldValues, Path } from "react-hook-form"
import { Controller, useFormContext } from "react-hook-form"
import type { TextareaFieldProps } from "../../../types/form.field.types"

export function FieldTextarea<
  TValues extends FieldValues,
  TName extends Path<TValues>,
>({
  name,
  label,
  description,
  placeholder,
  required,
  disabled,
  hidden,
  readOnly,
  loading,
  maxLength,
}: TextareaFieldProps<TValues, TName>) {
  const locale = useLocale()
  const t = useTranslations("ui")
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
        <TextareaField
          name={field.name}
          ref={field.ref}
          label={label ?? name}
          description={
            maxLength === undefined ? (
              description
            ) : (
              <>
                {description}
                <span className="block tabular-nums">
                  {t("charactersRemaining", {
                    count: maxLength - String(field.value ?? "").length,
                  })}
                </span>
              </>
            )
          }
          placeholder={placeholder}
          maxLength={maxLength}
          value={typeof field.value === "string" ? field.value : ""}
          onValueChange={field.onChange}
          onBlur={field.onBlur}
          required={required}
          disabled={disabled || isSubmitting}
          readOnly={readOnly}
          loading={loading}
          error={fieldState.error?.message}
          locale={locale}
        />
      )}
    />
  )
}
