"use client"

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@packages/ui/components/select"
import type { Ref } from "react"
import { useFieldKitLocalization } from "../field.localization"
import type {
  DisplayFieldOption,
  FieldBaseProps,
  FieldValueProps,
} from "../field.types"
import { FieldShell } from "../field-shell"

export type SelectFieldProps = FieldBaseProps &
  FieldValueProps<string | null> & {
    options: readonly DisplayFieldOption[]
    placeholder?: string
    emptyMessage?: string
    optionsError?: string
    size?: "sm" | "default" | "lg"
    alignItemWithTrigger?: boolean
    ref?: Ref<HTMLButtonElement> | undefined
  }

export function SelectField({
  options,
  value,
  defaultValue,
  onValueChange,
  placeholder,
  emptyMessage,
  optionsError,
  size = "default",
  alignItemWithTrigger = true,
  ref,
  ...field
}: SelectFieldProps) {
  const localized = useFieldKitLocalization({
    locale: field.locale,
    dir: field.dir,
  })
  return (
    <FieldShell {...field} error={field.error || optionsError}>
      {(control) => (
        <Select<string>
          name={field.name}
          items={options.map((option) => ({
            ...option,
            label: localized.text(option.label),
          }))}
          value={value}
          defaultValue={defaultValue}
          disabled={control.disabled}
          readOnly={field.readOnly}
          required={field.required}
          onValueChange={(next) => onValueChange?.(next)}
        >
          <SelectTrigger
            {...control}
            ref={ref}
            size={size}
            className="w-full"
            onBlur={field.onBlur}
          >
            <SelectValue
              placeholder={
                localized.text(placeholder) ??
                localized.message("field.select.placeholder")
              }
            />
          </SelectTrigger>
          <SelectContent
            dir={control.dir}
            lang={control.lang}
            alignItemWithTrigger={alignItemWithTrigger}
          >
            {options.length === 0 ? (
              <p role="status" className="p-2 text-xs text-muted-foreground">
                {localized.text(optionsError) ??
                  localized.text(emptyMessage) ??
                  localized.message("field.select.empty")}
              </p>
            ) : null}
            {options.map((option) => (
              <SelectItem
                key={option.value}
                value={option.value}
                disabled={option.disabled}
              >
                {option.description ? (
                  <span className="flex flex-col">
                    <span>{localized.text(option.label)}</span>
                    <span className="text-muted-foreground">
                      {localized.text(option.description)}
                    </span>
                  </span>
                ) : (
                  localized.text(option.label)
                )}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    </FieldShell>
  )
}
