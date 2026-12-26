"use client"

import { Input } from "@packages/ui/components/input"
import type { Ref } from "react"
import { useFieldKitLocalization } from "../field.localization"
import type { FieldBaseProps, FieldValueProps } from "../field.types"
import { FieldShell } from "../field-shell"

export type NumberFieldProps = FieldBaseProps &
  FieldValueProps<number | null> & {
    min?: number
    max?: number
    step?: number | "any"
    placeholder?: string
    ref?: Ref<HTMLInputElement> | undefined
  }

export function NumberField({
  value,
  defaultValue,
  onValueChange,
  min,
  max,
  step = "any",
  placeholder,
  ref,
  ...field
}: NumberFieldProps) {
  const localized = useFieldKitLocalization()
  return (
    <FieldShell {...field}>
      {(control) => (
        <Input
          {...control}
          ref={ref}
          name={field.name}
          type="number"
          value={value === undefined ? undefined : (value ?? "")}
          defaultValue={
            defaultValue === undefined ? undefined : (defaultValue ?? "")
          }
          min={min}
          max={max}
          step={step}
          placeholder={localized.text(placeholder)}
          onChange={(event) => {
            const numeric = event.currentTarget.valueAsNumber
            onValueChange?.(Number.isFinite(numeric) ? numeric : null)
          }}
          onBlur={field.onBlur}
          required={field.required}
          readOnly={field.readOnly}
        />
      )}
    </FieldShell>
  )
}
