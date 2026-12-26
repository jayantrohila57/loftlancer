"use client"

import { Button } from "@packages/ui/components/button"
import { useEffect, useId, useState } from "react"
import { useFieldKitLocalization } from "../field.localization"
import type { TextFieldProps } from "../fields/field-text"
import { TextField } from "../fields/field-text"
import { defineFieldPlugin, requiredIssue } from "./contract"

export type PasswordFieldProps = Omit<TextFieldProps, "type"> & {
  showPasswordLabel?: string | undefined
  hidePasswordLabel?: string | undefined
}

/** Masked string input with a local, accessible visibility control. */
export function PasswordField({
  id,
  className,
  disabled,
  readOnly,
  loading,
  hidden,
  showPasswordLabel,
  hidePasswordLabel,
  ...props
}: PasswordFieldProps) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const [revealed, setRevealed] = useState(false)
  const localized = useFieldKitLocalization({
    locale: props.locale,
    dir: props.dir,
  })
  const locked = Boolean(disabled || readOnly || loading || hidden)
  const visible = revealed && !locked

  useEffect(() => {
    if (locked) setRevealed(false)
  }, [locked])

  if (hidden) return null

  return (
    <div className={className} dir={props.dir} lang={localized.locale}>
      <TextField
        {...props}
        id={inputId}
        type={visible ? "text" : "password"}
        disabled={disabled}
        readOnly={readOnly}
        loading={loading}
      />
      <div className="mt-2 flex justify-end">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={locked}
          aria-controls={inputId}
          aria-pressed={visible}
          onClick={() => setRevealed((current) => !current)}
        >
          {visible
            ? hidePasswordLabel === undefined
              ? localized.t("field.password.hide", "Hide password")
              : localized.text(hidePasswordLabel)
            : showPasswordLabel === undefined
              ? localized.t("field.password.show", "Show password")
              : localized.text(showPasswordLabel)}
        </Button>
      </div>
    </div>
  )
}

export const passwordPlugin = defineFieldPlugin<string, PasswordFieldProps>({
  id: "password",
  Component: PasswordField,
  empty: "",
  validate: (value, { required }) =>
    value || !required ? undefined : requiredIssue,
})
