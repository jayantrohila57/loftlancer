"use client"

import { Switch } from "@packages/ui/components/switch"
import type { Ref } from "react"
import type { FieldBaseProps, FieldValueProps } from "../field.types"
import { FieldShell } from "../field-shell"

export type SwitchFieldProps = FieldBaseProps &
  FieldValueProps<boolean> & { ref?: Ref<HTMLElement> | undefined }

export function SwitchField({
  value,
  defaultValue,
  onValueChange,
  ref,
  ...field
}: SwitchFieldProps) {
  return (
    <FieldShell {...field} horizontal>
      {(control) => (
        <Switch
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
