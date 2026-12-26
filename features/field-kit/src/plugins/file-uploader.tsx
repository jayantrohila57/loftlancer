"use client"

import { Button } from "@packages/ui/components/button"
import { Upload } from "lucide-react"
import type { Ref } from "react"
import { useRef } from "react"
import type { FieldBaseProps, FieldValueProps } from "../field.types"
import { FieldShell } from "../field-shell"
import { defineFieldPlugin, requiredIssue } from "./contract"

export type FileUploaderProps = FieldBaseProps &
  FieldValueProps<readonly File[]> & {
    accept?: string
    multiple?: boolean
    buttonLabel: string
    inputRef?: Ref<HTMLInputElement>
    ref?: Ref<HTMLButtonElement>
  }

/** Shared native chooser for Loftlancer's uploader variants; upload remains host-owned. */
export function FilePickerInput({
  ref,
  accept,
  multiple,
  disabled,
  label,
  onFiles,
}: {
  ref?: Ref<HTMLInputElement>
  accept?: string
  multiple?: boolean
  disabled?: boolean
  label: string
  onFiles: (files: readonly File[]) => void
}) {
  return (
    <input
      ref={ref}
      type="file"
      accept={accept}
      multiple={multiple}
      aria-label={label}
      className="sr-only"
      tabIndex={-1}
      disabled={disabled}
      onChange={(event) => {
        const files = Array.from(event.currentTarget.files ?? [])
        event.currentTarget.value = ""
        if (files.length) onFiles(files)
      }}
    />
  )
}

export function FileUploaderField({
  accept,
  multiple,
  buttonLabel,
  inputRef,
  ref,
  onValueChange,
  ...field
}: FileUploaderProps) {
  const localRef = useRef<HTMLInputElement>(null)
  function setRef(element: HTMLInputElement | null) {
    localRef.current = element
    if (typeof inputRef === "function") inputRef(element)
    else if (inputRef) inputRef.current = element
  }
  const inactive = Boolean(field.disabled || field.readOnly || field.loading)
  return (
    <FieldShell {...field} group>
      {(control) => (
        <>
          <FilePickerInput
            ref={setRef}
            accept={accept}
            multiple={multiple}
            label={buttonLabel}
            disabled={inactive}
            onFiles={(files) => {
              if (!inactive) onValueChange?.(files)
            }}
          />
          <Button
            {...control}
            ref={ref}
            type="button"
            size="sm"
            disabled={inactive}
            onBlur={field.onBlur}
            onClick={() => localRef.current?.click()}
          >
            <Upload className="size-4" aria-hidden />
            {buttonLabel}
          </Button>
        </>
      )}
    </FieldShell>
  )
}
export const fileUploaderPlugin = defineFieldPlugin<
  readonly File[],
  FileUploaderProps
>({
  id: "loftlancer-file-uploader",
  Component: FileUploaderField,
  empty: [],
  validate: (files, { required }) =>
    required && !files.length ? requiredIssue : undefined,
})
