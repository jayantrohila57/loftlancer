"use client"

import {
  Field,
  FieldDescription,
  FieldError,
  FieldItem,
  FieldLabel,
} from "@packages/ui/components/field"
import { Fieldset, FieldsetLegend } from "@packages/ui/components/fieldset"
import { Radio, RadioGroup } from "@packages/ui/components/radio-group"
import { Skeleton } from "@packages/ui/components/skeleton"
import { cn } from "@packages/ui/lib/utils"
import type { ReactNode, Ref } from "react"
import { useId, useState } from "react"
import type { FieldBaseProps, FieldValueProps } from "../field.types"
import {
  appearancePreviewSelectableFrameClass,
  appearancePreviewTileClass,
} from "./appearance-preview"
import { defineFieldPlugin, requiredIssue } from "./contract"

/** Card-style radio row for a small set of choices with custom previews. */
export type VisualRadioPluginProps = FieldBaseProps &
  FieldValueProps<string> & {
    options: readonly {
      disabled?: boolean
      label: ReactNode
      preview: ReactNode
      value: string
    }[]
    ref?: Ref<HTMLElement>
  }
function getFieldDescribedBy(
  id: string,
  description: ReactNode,
  error: ReactNode
) {
  return (
    [description && `${id}-description`, error && `${id}-error`]
      .filter(Boolean)
      .join(" ") || undefined
  )
}
export function VisualRadioPluginField({
  name,
  label,
  description,
  options,
  required = false,
  disabled = false,
  hidden = false,
  readOnly = false,
  loading = false,
  value,
  defaultValue,
  onValueChange,
  onBlur,
  ref,
  error,
  id: propId,
  locale,
  dir,
  className,
}: VisualRadioPluginProps) {
  const [local, setLocal] = useState(defaultValue ?? "")
  const current = value ?? local
  const generatedId = useId()
  const id = propId ?? generatedId
  if (hidden) return null
  const inactive = disabled || readOnly || loading
  const change = (next: string) => {
    if (value === undefined) setLocal(next)
    onValueChange?.(next)
  }
  return (
    <Field
      className={cn("w-full gap-4", className)}
      lang={locale}
      dir={dir}
      name={name}
      invalid={Boolean(error)}
      disabled={inactive}
      render={(props) => <Fieldset {...props} />}
    >
      {label ? (
        <FieldsetLegend id={id} className="sr-only">
          {label}
        </FieldsetLegend>
      ) : null}
      {loading ? (
        <Skeleton className="h-28 w-full rounded-lg" />
      ) : (
        <RadioGroup
          className={cn(
            "grid w-full justify-items-start gap-4",
            options.length === 2
              ? "grid-cols-1 sm:grid-cols-2"
              : "grid-cols-1 sm:grid-cols-3"
          )}
          value={current ?? ""}
          onValueChange={change}
          aria-labelledby={label ? id : undefined}
          aria-required={required}
          aria-invalid={Boolean(error)}
          aria-describedby={getFieldDescribedBy(id, description, error)}
        >
          {options.map((option, index) => (
            <FieldItem
              key={option.value}
              className={appearancePreviewTileClass}
            >
              <FieldLabel
                className={`cursor-pointer flex-col items-start gap-2 ${appearancePreviewTileClass}`}
              >
                <span
                  className={cn(
                    appearancePreviewSelectableFrameClass(),
                    "block w-full"
                  )}
                >
                  {option.preview}
                </span>
                <span className="flex w-full items-center gap-2">
                  <Radio
                    className="peer shrink-0"
                    value={option.value}
                    disabled={inactive || option.disabled}
                    ref={index === 0 ? ref : undefined}
                    onBlur={onBlur}
                  />
                  <span className="text-sm not-peer-data-checked:text-muted-foreground peer-data-checked:font-medium peer-data-checked:text-foreground">
                    {option.label}
                  </span>
                </span>
              </FieldLabel>
            </FieldItem>
          ))}
        </RadioGroup>
      )}
      {description ? (
        <FieldDescription id={`${id}-description`}>
          {description}
        </FieldDescription>
      ) : null}
      {error ? (
        <FieldError id={`${id}-error`} match={true}>
          {error}
        </FieldError>
      ) : null}
    </Field>
  )
}

export const visual_radioPlugin = defineFieldPlugin<
  string,
  VisualRadioPluginProps
>({
  id: "loftlancer-visual-radio",
  empty: "",
  Component: VisualRadioPluginField,
  validate: (value, { required }) =>
    required && !value ? requiredIssue : undefined,
})
