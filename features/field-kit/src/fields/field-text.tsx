"use client"

import { Input } from "@packages/ui/components/input"
import type { ComponentProps, Ref } from "react"
import { useFieldKitLocalization } from "../field.localization"
import type { FieldBaseProps, FieldValueProps } from "../field.types"
import { FieldShell } from "../field-shell"

export type TextFieldProps = FieldBaseProps &
  FieldValueProps<string> & {
    type?: "text" | "email" | "password" | "search" | "tel" | "url"
    size?: "sm" | "default" | "lg"
    placeholder?: string
    autoComplete?: string
    maxLength?: number
    inputMode?: ComponentProps<"input">["inputMode"]
    ref?: Ref<HTMLInputElement> | undefined
  }

export function TextField({
  type = "text",
  value,
  defaultValue,
  onValueChange,
  size,
  placeholder,
  autoComplete,
  maxLength,
  inputMode,
  ref,
  ...field
}: TextFieldProps) {
  const localized = useFieldKitLocalization()
  return (
    <FieldShell {...field}>
      {(control) => (
        <Input
          {...control}
          ref={ref}
          name={field.name}
          type={type}
          size={size}
          value={value}
          defaultValue={defaultValue}
          onChange={(event) => onValueChange?.(event.currentTarget.value)}
          onBlur={field.onBlur}
          required={field.required}
          readOnly={field.readOnly}
          placeholder={localized.text(placeholder)}
          autoComplete={autoComplete}
          maxLength={maxLength}
          inputMode={inputMode}
        />
      )}
    </FieldShell>
  )
}
