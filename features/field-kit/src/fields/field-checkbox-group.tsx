"use client"

import { Checkbox } from "@packages/ui/components/checkbox"
import { FieldItem, FieldLabel } from "@packages/ui/components/field"
import type { Ref } from "react"
import { useRef, useState } from "react"
import { useFieldKitLocalization } from "../field.localization"
import type {
  FieldBaseProps,
  FieldOption,
  FieldValueProps,
} from "../field.types"
import { FieldShell } from "../field-shell"

export type CheckboxGroupFieldProps = FieldBaseProps &
  FieldValueProps<string[]> & {
    options: readonly FieldOption[]
    appearance?: "plain" | "card"
    ref?: Ref<HTMLElement> | undefined
  }

export function CheckboxGroupField({
  options,
  appearance = "plain",
  value,
  defaultValue,
  onValueChange,
  ref,
  ...field
}: CheckboxGroupFieldProps) {
  const localized = useFieldKitLocalization({
    locale: field.locale,
    dir: field.dir,
  })
  const [internal, setInternal] = useState(() => defaultValue ?? [])
  const selected = value ?? internal
  // Preserve successive uncontrolled edits before React commits a render.
  const snapshot = useRef(internal)
  const firstEnabled = options.findIndex((option) => !option.disabled)

  function change(option: string, checked: boolean) {
    if (field.disabled || field.readOnly || field.loading) return
    const current = value ?? snapshot.current
    if (current.includes(option) === checked) return
    const next = checked
      ? [...current, option]
      : current.filter((item) => item !== option)
    if (value === undefined) {
      snapshot.current = next
      setInternal(next)
    }
    onValueChange?.(next)
  }

  return (
    <FieldShell {...field} group>
      {({
        id,
        disabled,
        "aria-invalid": invalid,
        "aria-labelledby": labelledBy,
        "aria-describedby": describedBy,
      }) => {
        const requiredId = field.required ? `${id}-required` : undefined
        const groupDescription =
          [describedBy, requiredId].filter(Boolean).join(" ") || undefined
        return (
          <fieldset
            id={id}
            aria-labelledby={labelledBy}
            aria-describedby={groupDescription}
            disabled={disabled}
            className="min-w-0 space-y-2"
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget))
                field.onBlur?.()
            }}
          >
            {requiredId ? (
              <span id={requiredId} className="sr-only">
                {localized.message("field.group.required")}
              </span>
            ) : null}
            {options.map((option, index) => {
              const optionId = `${id}-${index}`
              const optionDescription = option.description
                ? `${optionId}-description`
                : undefined
              return (
                <FieldItem
                  className={
                    appearance === "card"
                      ? "flex items-start gap-3 rounded-md border p-3 has-[[data-checked]]:border-primary has-[[data-checked]]:bg-primary/5"
                      : "flex items-start gap-2"
                  }
                  key={option.value}
                >
                  <Checkbox
                    id={optionId}
                    ref={index === firstEnabled ? ref : undefined}
                    name={field.name}
                    value={option.value}
                    checked={selected.includes(option.value)}
                    onCheckedChange={(checked) => change(option.value, checked)}
                    disabled={disabled || option.disabled}
                    readOnly={field.readOnly}
                    aria-invalid={invalid}
                    aria-labelledby={`${optionId}-label`}
                    aria-describedby={
                      [groupDescription, optionDescription]
                        .filter(Boolean)
                        .join(" ") || undefined
                    }
                  />
                  <FieldLabel
                    htmlFor={optionId}
                    className="flex min-w-0 flex-1 flex-col gap-1"
                  >
                    <span id={`${optionId}-label`}>
                      {localized.text(option.label)}
                    </span>
                    {optionDescription ? (
                      <span
                        id={optionDescription}
                        className="text-muted-foreground"
                      >
                        {localized.text(option.description)}
                      </span>
                    ) : null}
                  </FieldLabel>
                </FieldItem>
              )
            })}
          </fieldset>
        )
      }}
    </FieldShell>
  )
}
