"use client"

import { Textarea } from "@packages/ui/components/textarea"
import type { Ref } from "react"
import { useFieldKitLocalization } from "../field.localization"
import type { FieldBaseProps, FieldValueProps } from "../field.types"
import { FieldShell } from "../field-shell"

export type TextareaFieldProps = FieldBaseProps &
  FieldValueProps<string> & {
    rows?: number
    maxLength?: number
    placeholder?: string
    ref?: Ref<HTMLTextAreaElement> | undefined
  }

export function TextareaField({
  value,
  defaultValue,
  onValueChange,
  rows = 3,
  maxLength,
  placeholder,
  ref,
  ...field
}: TextareaFieldProps) {
  const localized = useFieldKitLocalization()
  return (
    <FieldShell {...field}>
      {(control) => (
        <Textarea
          {...control}
          ref={ref}
          name={field.name}
          value={value}
          defaultValue={defaultValue}
          rows={rows}
          maxLength={maxLength}
          placeholder={localized.text(placeholder)}
          required={field.required}
          readOnly={field.readOnly}
          onChange={(event) => onValueChange?.(event.currentTarget.value)}
          onBlur={field.onBlur}
        />
      )}
    </FieldShell>
  )
}
