import type { FormHTMLAttributes, ReactNode } from "react"
import type {
  DefaultValues,
  FieldPath,
  FieldValues,
  UseFormReturn,
} from "react-hook-form"
import type { z } from "zod"
import type { FormKitLocalizationOptions } from "./form-kit.localization"

/** The consumer translates transport-specific failures into safe form messages. */
export type FormKitServerErrors<TInput extends FieldValues> = {
  form?: string
  fields?: Partial<Record<FieldPath<TInput>, string>>
}

export type FormKitProps<
  TInput extends FieldValues,
  TOutput extends FieldValues = TInput,
> = Omit<
  FormHTMLAttributes<HTMLFormElement>,
  "action" | "children" | "onSubmit" | "onReset"
> & {
  schema: z.ZodType<TOutput, TInput>
  defaultValues: DefaultValues<TInput>
  onSubmit: (values: TOutput) => void | Promise<void>
  /** A typed render function makes the form's control directly available. */
  children:
    | ReactNode
    | ((form: UseFormReturn<TInput, unknown, TOutput>) => ReactNode)
  isPending?: boolean
  localization?: FormKitLocalizationOptions | undefined
  /** Restore the original editable defaults after a successful submission. */
  resetOnSuccess?: boolean
  mapServerError?: (error: unknown) => FormKitServerErrors<TInput>
  fallbackError?: string
  /** Match the consuming application’s existing validation error aggregation. */
  criteriaMode?: "firstError" | "all"
  validationMode?: "onBlur" | "onChange" | "onSubmit" | "onTouched" | "all"
}
