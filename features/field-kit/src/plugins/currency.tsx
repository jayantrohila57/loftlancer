"use client"

import { useState } from "react"
import { useFieldKitLocalization } from "../field.localization"
import type { DecimalFieldProps } from "../fields/field-decimal"
import { DecimalField } from "../fields/field-decimal"
import { defineFieldPlugin, requiredIssue } from "./contract"

import { formatCurrencyDraft } from "./currency-value"

export {
  type CurrencyDisplayOptions,
  type CurrencyDisplayResult,
  formatCurrencyDraft,
} from "./currency-value"
export type CurrencyFieldProps = Omit<DecimalFieldProps, "currency"> & {
  currency: string
  maxFractionDigits?: number
  allowNegative?: boolean
  formattedLabel?: string
}

/** Editable decimal string plus a separate, read-only exact monetary display. */
export function CurrencyField({
  value,
  defaultValue,
  onValueChange,
  currency,
  maxFractionDigits,
  allowNegative,
  formattedLabel,
  label,
  description,
  ...props
}: CurrencyFieldProps) {
  const [internal, setInternal] = useState(defaultValue ?? "")
  const draft = value ?? internal
  const localized = useFieldKitLocalization({
    locale: props.locale,
    dir: props.dir,
  })
  const result = formatCurrencyDraft(draft, {
    currency,
    locale: localized.locale ?? "en-US",
    ...(maxFractionDigits !== undefined ? { maxFractionDigits } : {}),
    ...(allowNegative !== undefined ? { allowNegative } : {}),
  })

  return (
    <DecimalField
      {...props}
      currency={currency}
      label={localized.text(label)}
      value={draft}
      onValueChange={(next) => {
        if (value === undefined) setInternal(next)
        onValueChange?.(next)
      }}
      description={
        description || (!props.loading && result.status === "valid") ? (
          <>
            {localized.text(description)}
            {!props.loading && result.status === "valid" ? (
              <span className="mt-1 flex flex-wrap gap-1">
                {localized.text(formattedLabel ?? "Formatted amount")} {":"}
                <bdi className="font-medium text-foreground tabular-nums">
                  {result.formatted}
                </bdi>
              </span>
            ) : null}
          </>
        ) : undefined
      }
    />
  )
}

export const currencyPlugin = defineFieldPlugin<string, CurrencyFieldProps>({
  id: "currency",
  Component: CurrencyField,
  empty: "",
  validate: (value, { required, ...options }) =>
    !value
      ? required
        ? requiredIssue
        : undefined
      : formatCurrencyDraft(value, {
            ...options,
            locale: options.locale ?? "en-US",
          }).status === "valid"
        ? undefined
        : { key: "field.currency.invalid", fallback: "Enter a valid amount." },
})
