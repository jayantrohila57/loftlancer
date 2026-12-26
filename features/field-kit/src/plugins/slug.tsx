"use client"

import { useState } from "react"
import type { TextFieldProps } from "../fields/field-text"
import { TextField } from "../fields/field-text"
import { defineFieldPlugin, requiredIssue } from "./contract"

export type SlugFieldProps = Omit<TextFieldProps, "type"> & {
  /** Opt in to ASCII path-segment normalization when the input loses focus. */
  normalizeOnBlur?: boolean | undefined
}

/** Example ASCII URL path-segment policy. Does not imply uniqueness or reserve a route. */
export function normalizeSlug(draft: string): string {
  return draft
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
}

/** Returns true for one or more lowercase ASCII alphanumeric segments. */
export function isValidSlug(value: string): boolean {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)
}

/** A string field whose optional blur normalization is explicit, never automatic while typing. */
export function SlugField({
  value,
  defaultValue,
  onValueChange,
  onBlur,
  normalizeOnBlur = false,
  autoComplete = "off",
  disabled,
  readOnly,
  loading,
  hidden,
  ...field
}: SlugFieldProps) {
  const [local, setLocal] = useState(defaultValue ?? "")
  const draft = value ?? local

  function change(next: string) {
    if (value === undefined) setLocal(next)
    onValueChange?.(next)
  }

  function blur() {
    if (normalizeOnBlur && !disabled && !readOnly && !loading && !hidden) {
      const normalized = normalizeSlug(draft)
      if (normalized !== draft) change(normalized)
    }
    onBlur?.()
  }

  return (
    <TextField
      {...field}
      type="text"
      autoComplete={autoComplete}
      value={draft}
      onValueChange={change}
      onBlur={blur}
      disabled={disabled}
      readOnly={readOnly}
      loading={loading}
      hidden={hidden}
    />
  )
}

export const slugPlugin = defineFieldPlugin<string, SlugFieldProps>({
  id: "slug",
  Component: SlugField,
  empty: "",
  validate: (value, { required }) =>
    !value
      ? required
        ? requiredIssue
        : undefined
      : isValidSlug(value)
        ? undefined
        : {
            key: "field.slug.invalid",
            fallback: "Use lowercase letters, numbers and single hyphens.",
          },
})
