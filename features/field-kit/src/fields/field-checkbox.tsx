"use client"

import { Checkbox } from "@packages/ui/components/checkbox"
import type { Ref } from "react"
import type { FieldBaseProps, FieldValueProps } from "../field.types"
import { FieldShell } from "../field-shell"

export type CheckboxFieldProps = FieldBaseProps &
  FieldValueProps<boolean> & { ref?: Ref<HTMLElement> | undefined }

export function CheckboxField({
  value,
  defaultValue,
  onValueChange,
  ref,
  ...field
}: CheckboxFieldProps) {
  return (
    <FieldShell {...field} horizontal>
      {(control) => (
        <Checkbox
          {...control}
          ref={ref}
          name={field.name}
          checked={value}
          defaultChecked={defaultValue}
          onCheckedChange={(checked) => onValueChange?.(checked)}
          onBlur={field.onBlur}
          readOnly={field.readOnly}
          required={field.required}
        />
      )}
    </FieldShell>
  )
}
