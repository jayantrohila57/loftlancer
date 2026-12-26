"use client"

import { Input } from "@packages/ui/components/input"
import type { Ref } from "react"
import { useFieldKitLocalization } from "../field.localization"
import type { FieldBaseProps, FieldValueProps } from "../field.types"
import { FieldShell } from "../field-shell"
import { getDecimalSeparator } from "./decimal-value"

export {
  type DecimalParseOptions,
  type DecimalParseResult,
  getDecimalSeparator,
  parseDecimalInput,
} from "./decimal-value"
export type DecimalFieldProps = FieldBaseProps &
  FieldValueProps<string> & {
    /** Locale for the visible decimal separator. Defaults to en-US, not browser locale. */
    locale?: string
    /** Explicit currency code in the label. This does not convert or round the draft. */
    currency?: string
    placeholder?: string
    ref?: Ref<HTMLInputElement> | undefined
  }

export function DecimalField({
  locale,
  currency,
  placeholder,
  value,
  defaultValue,
  onValueChange,
  ref,
  label,
  ...field
}: DecimalFieldProps) {
  const localized = useFieldKitLocalization({ locale, dir: field.dir })
  const separator = getDecimalSeparator(localized.locale ?? "en-US")
  return (
    <FieldShell
      {...field}
      locale={localized.locale}
      label={
        currency ? (
          <>
            {label}
            {" ("}
            {currency}
            {")"}
          </>
        ) : (
          label
        )
      }
    >
      {(control) => (
        <Input
          {...control}
          ref={ref}
          name={field.name}
          type="text"
          inputMode="decimal"
          dir="ltr"
          placeholder={placeholder ?? `0${separator}00`}
          value={value}
          defaultValue={defaultValue}
          onChange={(event) => onValueChange?.(event.currentTarget.value)}
          onBlur={field.onBlur}
          required={field.required}
          readOnly={field.readOnly}
          autoComplete="off"
        />
      )}
    </FieldShell>
  )
}
