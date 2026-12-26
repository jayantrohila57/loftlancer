"use client"

import { Input } from "@packages/ui/components/input"
import type { Ref } from "react"
import type { FieldBaseProps, FieldValueProps } from "../field.types"
import { FieldShell } from "../field-shell"

export type DateTimeFieldProps = FieldBaseProps &
  FieldValueProps<string | null> & {
    type?: "date" | "month" | "time" | "datetime-local"
    min?: string
    max?: string
    step?: number | "any"
    ref?: Ref<HTMLInputElement> | undefined
  }

export function DateTimeField({
  type = "date",
  min,
  max,
  step,
  value,
  defaultValue,
  onValueChange,
  ref,
  ...field
}: DateTimeFieldProps) {
  return (
    <FieldShell {...field}>
      {(control) => (
        <Input
          {...control}
          ref={ref}
          name={field.name}
          type={type}
          min={min}
          max={max}
          step={step}
          value={value === undefined ? undefined : (value ?? "")}
          defaultValue={
            defaultValue === undefined ? undefined : (defaultValue ?? "")
          }
          onChange={(event) =>
            onValueChange?.(event.currentTarget.value || null)
          }
          onBlur={field.onBlur}
          required={field.required}
          readOnly={field.readOnly}
        />
      )}
    </FieldShell>
  )
}
