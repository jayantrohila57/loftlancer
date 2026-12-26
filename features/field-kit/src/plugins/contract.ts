import type { FunctionComponent } from "react"
import type { FieldKitTranslator } from "../field.localization"
import type { FieldBaseProps, FieldValueProps } from "../field.types"

/** Options belong to the plugin. Its host owns the draft and decides when to validate. */
export type PluginOptions<Props> = Omit<
  Props,
  keyof FieldBaseProps | keyof FieldValueProps<unknown> | "ref"
> &
  Pick<FieldBaseProps, "locale" | "dir" | "required">

export type PluginIssue = { key: string; fallback: string }
export type FieldPlugin<
  Value,
  Props extends FieldBaseProps & FieldValueProps<Value>,
> = {
  readonly id: string
  readonly Component: FunctionComponent<Props>
  readonly empty: Value
  readonly validate: (
    value: Value,
    options: PluginOptions<Props>
  ) => PluginIssue | undefined
}

export function defineFieldPlugin<
  Value,
  Props extends FieldBaseProps & FieldValueProps<Value>,
>(definition: FieldPlugin<Value, Props>): FieldPlugin<Value, Props> {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(definition.id))
    throw new TypeError("Invalid field plugin ID.")
  return Object.freeze(definition)
}

export function pluginMessage(
  issue: PluginIssue | undefined,
  translate?: FieldKitTranslator
) {
  return issue && (translate?.(issue.key, issue.fallback) ?? issue.fallback)
}

export const requiredIssue = {
  key: "field.required",
  fallback: "Enter a value.",
} as const
