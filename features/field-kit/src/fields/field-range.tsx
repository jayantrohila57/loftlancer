"use client"

import { createFormatter } from "next-intl"
import type { Ref } from "react"
import { useState } from "react"
import { useFieldKitLocalization } from "../field.localization"
import type { FieldBaseProps, FieldValueProps } from "../field.types"
import { FieldShell } from "../field-shell"

export type RangeFieldProps = Omit<FieldBaseProps, "required"> &
  FieldValueProps<number> & {
    min?: number
    max?: number
    step?: number
    formatValue?: (value: number) => string
    ref?: Ref<HTMLInputElement> | undefined
  }

function normalizeRange(value: number, min: number, max: number, step: number) {
  if (
    !Number.isSafeInteger(min) ||
    !Number.isSafeInteger(max) ||
    max <= min ||
    !Number.isSafeInteger(max - min) ||
    !Number.isSafeInteger(step) ||
    step < 1 ||
    step > max - min
  ) {
    throw new RangeError(
      "Range requires safe integer bounds and a positive integer step within the range"
    )
  }
  const bounded = Number.isFinite(value)
    ? Math.max(min, Math.min(max, value))
    : min
  const ticks = Math.min(
    Math.round((bounded - min) / step),
    Math.floor((max - min) / step)
  )
  return min + ticks * step
}

export function RangeField({
  min = 0,
  max = 100,
  step = 1,
  value,
  defaultValue,
  onValueChange,
  formatValue,
  ref,
  ...field
}: RangeFieldProps) {
  const [internal, setInternal] = useState(() => defaultValue ?? min)
  const current = normalizeRange(value ?? internal, min, max, step)
  const localized = useFieldKitLocalization({
    locale: field.locale,
    dir: field.dir,
  })
  const display =
    formatValue?.(current) ??
    (localized.locale
      ? createFormatter({ locale: localized.locale }).number(current, {
          useGrouping: false,
        })
      : String(current))

  return (
    <FieldShell {...field}>
      {(control) => (
        <div className="flex min-w-0 items-center gap-3">
          <input
            {...control}
            ref={ref}
            type="range"
            name={field.name}
            min={min}
            max={max}
            step={step}
            value={current}
            disabled={control.disabled || field.readOnly}
            aria-valuetext={
              formatValue || localized.locale ? display : undefined
            }
            aria-readonly={field.readOnly || undefined}
            onChange={(event) => {
              if (control.disabled || field.readOnly) return
              const next = normalizeRange(
                event.currentTarget.valueAsNumber,
                min,
                max,
                step
              )
              if (value === undefined) setInternal(next)
              onValueChange?.(next)
            }}
            onBlur={field.onBlur}
            className="h-7 min-w-0 flex-1 cursor-pointer accent-primary disabled:cursor-not-allowed disabled:opacity-50"
          />
          {field.readOnly && !control.disabled && field.name ? (
            <input type="hidden" name={field.name} value={current} />
          ) : null}
          <span
            aria-hidden="true"
            className="shrink-0 text-sm font-medium tabular-nums"
          >
            {display}
          </span>
        </div>
      )}
    </FieldShell>
  )
}
