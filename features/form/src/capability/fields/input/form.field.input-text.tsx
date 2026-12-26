"use client"

import { PasswordField } from "@features/field-kit/fields/password"
import { TextField } from "@features/field-kit/fields/text"
import { advancedTextPlugin } from "@features/field-kit/plugins/advanced-text"
import { useLocale, useTranslations } from "next-intl"
import type { FieldValues, Path } from "react-hook-form"
import { Controller, useFormContext } from "react-hook-form"
import type { TextFieldProps } from "../../../types/form.field.types"

export function FieldText<
  TValues extends FieldValues,
  TName extends Path<TValues>,
>(props: TextFieldProps<TValues, TName>) {
  const {
    name,
    type,
    inputType,
    label,
    description,
    placeholder,
    required,
    disabled,
    hidden,
    readOnly,
    loading,
    showStrength,
    defaultCallingCode,
    asyncStatus,
    asyncStatusLabels,
  } = props
  const locale = useLocale()
  const t = useTranslations("ui")
  const {
    control,
    formState: { isSubmitting },
  } = useFormContext<TValues>()
  if (hidden) return null
  const nativeType = type === "text" ? (inputType ?? "text") : type
  const messages = {
    telephoneNumber: t("telephoneNumber"),
    countryCallingCode: t("countryCallingCode"),
    other: t("other"),
    checkingImageURL: t("checkingImageURL"),
    imageURLVerified: t("imageURLVerified"),
    imageURLCouldNotBeLoaded: t("imageURLCouldNotBeLoaded"),
    hidePassword: t("hidePassword"),
    showPassword: t("showPassword"),
    clearSearch: t("clearSearch"),
  }
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => {
        const binding = {
          name: field.name,
          label: label ?? name,
          description,
          placeholder,
          required,
          disabled: disabled || isSubmitting,
          readOnly,
          loading,
          locale,
          ref: field.ref,
          value: typeof field.value === "string" ? field.value : "",
          onValueChange: field.onChange,
          onBlur: field.onBlur,
          error: fieldState.error?.message,
        }
        if (
          (nativeType === "email" || nativeType === "text") &&
          (!asyncStatus || asyncStatus === "idle") &&
          !asyncStatusLabels
        )
          return <TextField {...binding} type={nativeType} />
        if (nativeType === "password" && !showStrength)
          return (
            <PasswordField
              {...binding}
              showPasswordLabel={messages.showPassword}
              hidePasswordLabel={messages.hidePassword}
            />
          )
        return (
          <advancedTextPlugin.Component
            {...binding}
            type={type}
            inputType={inputType}
            showStrength={showStrength}
            defaultCallingCode={defaultCallingCode}
            asyncStatus={asyncStatus}
            asyncStatusLabels={asyncStatusLabels}
            messages={messages}
          />
        )
      }}
    />
  )
}
