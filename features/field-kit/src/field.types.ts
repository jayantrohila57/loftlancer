import type { ReactNode } from "react"

export type FieldBaseProps = {
  id?: string | undefined
  locale?: string | undefined
  dir?: "ltr" | "rtl" | undefined
  name?: string | undefined
  label: ReactNode
  description?: ReactNode
  error?: ReactNode
  required?: boolean | undefined
  disabled?: boolean | undefined
  readOnly?: boolean | undefined
  loading?: boolean | undefined
  hidden?: boolean | undefined
  className?: string | undefined
  hideLabel?: boolean | undefined
  onBlur?: (() => void) | undefined
}

export type FieldValueProps<T> = {
  value?: T | undefined
  defaultValue?: T | undefined
  onValueChange?: ((value: T) => void) | undefined
}

export type FieldOption = {
  value: string
  label: string
  description?: string
  disabled?: boolean
}

/** Consumer presentation options can include existing localized React content. */
export type DisplayFieldOption = Omit<FieldOption, "label" | "description"> & {
  label: ReactNode
  description?: ReactNode
}
