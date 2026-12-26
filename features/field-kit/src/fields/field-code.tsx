"use client"

import { Input } from "@packages/ui/components/input"
import type { Ref } from "react"
import { useState } from "react"
import type { FieldBaseProps, FieldValueProps } from "../field.types"
import { FieldShell } from "../field-shell"

export type CodeFieldProps = FieldBaseProps &
  FieldValueProps<string> & {
    length?: number
    autoComplete?: "off" | "one-time-code"
    placeholder?: string
    ref?: Ref<HTMLInputElement> | undefined
  }

export function CodeField({
  length = 6,
  autoComplete = "off",
  placeholder,
  value,
  defaultValue = "",
  onValueChange,
  ref,
  ...field
}: CodeFieldProps) {
  if (!Number.isSafeInteger(length) || length < 1 || length > 32) {
    throw new RangeError("Code length must be an integer from 1 to 32")
  }
  const normalize = (input: string) =>
    input.replace(/[^0-9]/g, "").slice(0, length)
  const [internal, setInternal] = useState(() => normalize(defaultValue))
  return (
    <FieldShell {...field}>
      {(control) => (
        <Input
          {...control}
          ref={ref}
          name={field.name}
          type="text"
          inputMode="numeric"
          dir="ltr"
          autoComplete={autoComplete}
          pattern={`[0-9]{${length}}`}
          placeholder={placeholder ?? "0".repeat(length)}
          value={value === undefined ? normalize(internal) : value}
          readOnly={field.readOnly}
          required={field.required}
          onChange={(event) => {
            if (field.readOnly || control.disabled) return
            const next = normalize(event.currentTarget.value)
            if (value === undefined) setInternal(next)
            onValueChange?.(next)
          }}
          onBlur={field.onBlur}
          className="font-mono tracking-widest"
        />
      )}
    </FieldShell>
  )
}
