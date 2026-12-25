"use client"

import { DirectionProvider } from "@base-ui/react/direction-provider"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@packages/ui/components/field"
import { Skeleton } from "@packages/ui/components/skeleton"
import { cn } from "@packages/ui/lib/utils"
import type { ReactNode } from "react"
import { useId, useRef } from "react"
import {
  useFieldDirection,
  useFieldKitLocalization,
} from "./field.localization"
import type { FieldBaseProps } from "./field.types"

type ControlProps = {
  id: string
  disabled: boolean
  dir: "ltr" | "rtl"
  lang: string | undefined
  "aria-invalid": boolean | undefined
  "aria-describedby": string | undefined
  "aria-labelledby": string
  "aria-required": boolean | undefined
}

type FieldShellProps = FieldBaseProps & {
  group?: boolean
  horizontal?: boolean
  children: (props: ControlProps) => ReactNode
}

export function FieldShell({
  id: propId,
  dir,
  locale,
  label,
  description,
  error,
  required,
  disabled,
  loading,
  hidden,
  className,
  hideLabel,
  group = false,
  horizontal = false,
  children,
}: FieldShellProps) {
  const generatedId = useId()
  const fieldRef = useRef<HTMLDivElement>(null)
  const localized = useFieldKitLocalization({ dir, locale })
  const direction = useFieldDirection(fieldRef, localized.dir, hidden)
  const id = propId ?? generatedId
  if (hidden) return null
  const inactive = Boolean(disabled || loading)
  const labelId = `${id}-label`
  const descriptionId = `${id}-description`
  const errorId = `${id}-error`
  const invalid = Boolean(error)
  const describedBy =
    [description ? descriptionId : null, error ? errorId : null]
      .filter(Boolean)
      .join(" ") || undefined
  const labelContent = (
    <>
      {localized.text(label)}
      {required ? (
        <span aria-hidden="true" className="text-destructive">
          {"*"}
        </span>
      ) : null}
    </>
  )
  const control = (
    <div
      className={horizontal ? "relative shrink-0" : "relative w-full min-w-0"}
    >
      <div className={loading ? "invisible" : undefined}>
        {children({
          id,
          disabled: inactive,
          dir: direction,
          lang: localized.locale,
          "aria-invalid": invalid || undefined,
          "aria-describedby": describedBy,
          "aria-labelledby": labelId,
          "aria-required": required || undefined,
        })}
      </div>
      {loading ? (
        <>
          <Skeleton
            aria-hidden="true"
            className="absolute inset-0 rounded-md"
          />
          <span className="sr-only" role="status">
            {localized.message("field.loading")}
          </span>
        </>
      ) : null}
    </div>
  )
  const copy = (
    <>
      {group ? (
        <span
          id={labelId}
          className={hideLabel ? "sr-only" : "text-sm font-medium"}
        >
          {labelContent}
        </span>
      ) : (
        <FieldLabel
          id={labelId}
          htmlFor={id}
          className={hideLabel ? "sr-only" : undefined}
        >
          {labelContent}
        </FieldLabel>
      )}
      {horizontal ? null : control}
      {description ? (
        <FieldDescription id={descriptionId}>
          {localized.text(description)}
        </FieldDescription>
      ) : null}
      {error ? (
        <FieldError id={errorId} match>
          {localized.text(error)}
        </FieldError>
      ) : null}
    </>
  )
  return (
    <DirectionProvider direction={direction}>
      <Field
        ref={fieldRef}
        dir={localized.dir ?? (direction === "rtl" ? "rtl" : undefined)}
        lang={localized.locale}
        invalid={invalid}
        disabled={inactive}
        data-disabled={inactive || undefined}
        data-invalid={invalid || undefined}
        aria-busy={loading || undefined}
        className={cn(
          "w-full",
          horizontal && "flex-row items-center",
          className
        )}
      >
        {horizontal ? (
          <>
            {control}
            <div className="min-w-0 flex-1 space-y-1">{copy}</div>
          </>
        ) : (
          copy
        )}
      </Field>
    </DirectionProvider>
  )
}
