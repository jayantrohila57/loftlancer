"use client"

import type { FormKitProps, FormKitServerErrors } from "@features/form-kit"
import { FormKit as CoreFormKit, useFormKitPending } from "@features/form-kit"
import { FormBody, FormSection, FormShell } from "@features/form-kit/layout"
import { cn } from "@packages/ui/lib/utils"
import { useLocale, useTranslations } from "next-intl"
import type { ComponentProps, ReactNode } from "react"
import { Children, Fragment, isValidElement, useId } from "react"
import type { FieldPath, FieldValues } from "react-hook-form"
import { FormField } from "./capability/form.fields"
import {
  FormKitFormIdProvider,
  useFormKitFormId,
} from "./capability/form.form-id.context"
import type { FormKitProps as LoftlancerLayoutProps } from "./types/form.form-kit.types"
import { mapUnknownServerError } from "./utils/form.server-errors"

/** Loftlancer-specific layout composition. Feature Kit owns form state. */
type ComposedFormProps<
  TInput extends FieldValues,
  TOutput extends FieldValues = TInput,
> = LoftlancerLayoutProps<TInput, TOutput> &
  Pick<
    FormKitProps<TInput, TOutput>,
    | "fallbackError"
    | "mapServerError"
    | "isPending"
    | "resetOnSuccess"
    | "validationMode"
  >

function Group({ children }: { children: ReactNode }) {
  return <>{children}</>
}

function flattenSlots(children: ReactNode): ReactNode[] {
  const slots: ReactNode[] = []
  Children.forEach(children, (child) => {
    if (
      isValidElement<{ children?: ReactNode }>(child) &&
      (child.type === Fragment || child.type === Group)
    ) {
      slots.push(...flattenSlots(child.props.children))
      return
    }
    slots.push(child)
  })
  return slots
}

function mapLegacyError<TInput extends FieldValues>(
  error: unknown
): FormKitServerErrors<TInput> {
  const result = mapUnknownServerError(error)
  const normalized = Array.isArray(result) ? { fields: result } : result
  return {
    ...("form" in normalized && normalized.form
      ? { form: normalized.form }
      : {}),
    fields: Object.fromEntries(
      (normalized.fields ?? []).map(({ path, message }) => [path, message])
    ) as Partial<Record<FieldPath<TInput>, string>>,
  }
}

function LoftlancerFormRoot<
  TInput extends FieldValues,
  TOutput extends FieldValues = TInput,
>({
  schema,
  defaultValues,
  onSubmit,
  children,
  variant = "card",
  fillViewport = false,
  formId: formIdProp,
  mapServerError,
  fallbackError,
  ...options
}: ComposedFormProps<TInput, TOutput>) {
  const generatedId = useId()
  const formId = formIdProp ?? generatedId
  const locale = useLocale()
  const slots = flattenSlots(children)
  const actions = slots.filter(
    (child) => isValidElement(child) && child.type === Actions
  )
  const fields = slots.filter(
    (child) => !isValidElement(child) || child.type !== Actions
  )
  const embedded = variant === "embedded"
  return (
    <CoreFormKit<TInput, TOutput>
      id={formId}
      lang={locale}
      schema={schema}
      defaultValues={defaultValues}
      onSubmit={onSubmit}
      mapServerError={
        mapServerError ??
        ((error) => {
          const mapped = mapLegacyError<TInput>(error)
          if (fallbackError && mapped.form) {
            // A caller-provided fallback is safer than a transport error message.
            return { fields: mapped.fields ?? {}, form: fallbackError }
          }
          return mapped
        })
      }
      fallbackError={fallbackError}
      criteriaMode="all"
      className={cn(
        "@container/form [&>[data-slot=form-kit-error]]:px-4 [&>[data-slot=form-kit-error]]:py-2",
        embedded
          ? "flex min-h-0 w-full flex-col gap-4 [&_[data-slot=form-kit-actions]]:p-0"
          : "flex h-full min-h-0 w-full flex-col overflow-hidden rounded-lg border bg-card text-card-foreground shadow-sm"
      )}
      {...options}
    >
      <FormKitFormIdProvider formId={formId}>
        <FormShell
          className={cn(
            embedded
              ? "w-full gap-4"
              : fillViewport
                ? "min-h-0 flex-1 gap-0 overflow-hidden"
                : "block min-h-0 flex-1 gap-0 overflow-y-auto"
          )}
        >
          <FormBody
            className={cn(
              "flex flex-col gap-4",
              embedded
                ? "w-full"
                : fillViewport
                  ? "min-h-0 flex-1 overflow-hidden p-0"
                  : "p-4"
            )}
          >
            {fields}
          </FormBody>
        </FormShell>
        {actions}
      </FormKitFormIdProvider>
    </CoreFormKit>
  )
}

function Section({
  title,
  description,
  children,
}: {
  title?: ReactNode
  description?: ReactNode
  children: ReactNode
}) {
  const hasHeading = Boolean(title || description)
  return (
    <FormSection
      title={title}
      description={description}
      aria-labelledby={hasHeading && title ? undefined : ""}
      className={cn(
        "w-full grid-cols-1 gap-4 border-b border-border pb-4 last:border-b-0 last:pb-0",
        "[&>div:first-child]:w-full [&>div:first-child]:min-w-0 [&>div:first-child_p]:text-sm [&>div:last-child]:block [&>div:last-child]:w-full [&>div:last-child]:min-w-0 [&>div:last-child]:self-start [&>div:last-child]:text-left",
        hasHeading
          ? "@min-[40rem]/form:grid-cols-6 @min-[40rem]/form:[&>div:first-child]:col-span-2 @min-[40rem]/form:[&>div:last-child]:col-span-4"
          : "[&>div:first-child]:hidden"
      )}
    >
      {children}
    </FormSection>
  )
}

function Actions({
  children,
  className,
}: ComponentProps<typeof CoreFormKit.Actions>) {
  return (
    <CoreFormKit.Actions
      className={cn(
        "flex shrink-0 flex-wrap items-center justify-end gap-2 p-1",
        className
      )}
    >
      {children}
    </CoreFormKit.Actions>
  )
}

function Submit({
  children,
  pendingChildren,
  ...props
}: ComponentProps<typeof CoreFormKit.Submit>) {
  const t = useTranslations("ui")
  const formId = useFormKitFormId()
  const pending = useFormKitPending()
  return (
    <CoreFormKit.Submit
      form={formId}
      loading={pending}
      pendingChildren={pendingChildren ?? t("submitting")}
      aria-label={pending ? t("submitting") : t("submit")}
      {...props}
    >
      {children ?? t("submit")}
    </CoreFormKit.Submit>
  )
}

function Reset({
  children,
  ...props
}: ComponentProps<typeof CoreFormKit.Reset>) {
  const t = useTranslations("ui")
  const formId = useFormKitFormId()
  return (
    <CoreFormKit.Reset form={formId} {...props}>
      {children ?? t("reset")}
    </CoreFormKit.Reset>
  )
}

/**
 * Loftlancer layout and field bindings compose the independent released Form Kit.
 * Field implementations are imported registry components or Loftlancer plugins.
 */
export const LoftlancerForm = Object.assign(LoftlancerFormRoot, {
  Field: FormField,
  Section,
  Group,
  Actions,
  Submit,
  Reset,
})
export { useFormKitFormId }
