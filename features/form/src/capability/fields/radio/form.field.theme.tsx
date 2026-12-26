"use client"
import { ThemePluginField } from "@features/field-kit/plugins/theme"
import { useLocale, useTranslations } from "next-intl"
import type { FieldValues, Path } from "react-hook-form"
import { Controller, useFormContext } from "react-hook-form"
import type { ThemeFieldProps } from "../../../types/form.field.types"

export function FieldTheme<
  TValues extends FieldValues,
  TName extends Path<TValues>,
>({
  name,
  label,
  disabled,
  hidden,
  ...props
}: ThemeFieldProps<TValues, TName>) {
  const locale = useLocale()
  const t = useTranslations("ui")
  const messages = { system: t("system"), light: t("light"), dark: t("dark") }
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
        <ThemePluginField
          {...props}
          messages={messages}
          name={field.name}
          label={label ?? t("chooseTheme")}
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
