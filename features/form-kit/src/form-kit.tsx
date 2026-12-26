"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { Button } from "@packages/ui/components/button"
import type { ComponentProps, FormEvent, ReactNode } from "react"
import { createContext, useContext, useEffect, useRef, useState } from "react"
import type {
  ControllerFieldState,
  FieldPath,
  FieldValues,
} from "react-hook-form"
import { Controller, FormProvider, useForm } from "react-hook-form"
import { firstInvalidField, formErrorMessage } from "./form-kit.errors"
import {
  FormKitProvider,
  useFormKitLocalization,
} from "./form-kit.localization"
import type { FormKitProps } from "./form-kit.types"

const PendingContext = createContext(false)

/** True while either validation or a caller's asynchronous submission is running. */
export function useFormKitPending() {
  return useContext(PendingContext)
}

function FormKitRoot<
  TInput extends FieldValues,
  TOutput extends FieldValues = TInput,
>({ localization, dir, lang, ...props }: FormKitProps<TInput, TOutput>) {
  return (
    <FormKitProvider
      {...localization}
      dir={dir === "ltr" || dir === "rtl" ? dir : localization?.dir}
      locale={lang ?? localization?.locale}
    >
      <FormKitInner<TInput, TOutput>
        {...props}
        {...(dir === undefined ? {} : { dir })}
        {...(lang === undefined ? {} : { lang })}
      />
    </FormKitProvider>
  )
}

function FormKitInner<
  TInput extends FieldValues,
  TOutput extends FieldValues = TInput,
>({
  schema,
  defaultValues,
  children,
  onSubmit,
  isPending = false,
  resetOnSuccess = false,
  mapServerError,
  fallbackError: fallbackErrorProp,
  validationMode = "onSubmit",
  criteriaMode = "firstError",
  ...formProps
}: FormKitProps<TInput, TOutput>) {
  const localized = useFormKitLocalization()
  const fallbackError = fallbackErrorProp ?? localized.message("form.error")
  const form = useForm<TInput, unknown, TOutput>({
    resolver: zodResolver(schema),
    defaultValues,
    mode: validationMode,
    criteriaMode,
    reValidateMode: "onChange",
    shouldFocusError: false,
  })
  const submitting = useRef(false)
  const [focusPath, setFocusPath] = useState<FieldPath<TInput> | null>(null)
  const { clearErrors, reset, setError, setFocus, formState } = form
  const pending = isPending || formState.isSubmitting
  const { server } = formState.errors.root ?? {}
  const rootError =
    server?.type === "form-kit-fallback"
      ? fallbackError
      : formErrorMessage(formState.errors)

  useEffect(() => {
    if (pending || focusPath === null) return
    setFocus(focusPath)
    setFocusPath(null)
  }, [focusPath, pending, setFocus])

  function applyError(error: unknown) {
    const mapped = mapServerError?.(error)
    let first: FieldPath<TInput> | null = null
    for (const [name, message] of Object.entries(mapped?.fields ?? {})) {
      if (typeof message !== "string" || !message.trim()) continue
      const path = name as FieldPath<TInput>
      setError(path, { type: "server", message })
      first ??= path
    }
    const message = mapped?.form?.trim()
    if (message || first === null) {
      setError("root.server", {
        type: message ? "server" : "form-kit-fallback",
        message: message || fallbackError,
      })
    }
    setFocusPath(first)
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting.current || pending) return
    submitting.current = true
    clearErrors("root.server")
    setFocusPath(null)
    let succeeded = false
    try {
      await form.handleSubmit(
        async (values) => {
          try {
            await onSubmit(values)
            succeeded = true
          } catch (error) {
            applyError(error)
          }
        },
        (errors) => setFocusPath(firstInvalidField(errors) ?? null)
      )(event)
      if (succeeded && resetOnSuccess) reset()
    } catch {
      // A resolver or a consumer-provided error mapper can fail, too.
      setError("root.server", {
        type: "form-kit-fallback",
        message: fallbackError,
      })
    } finally {
      submitting.current = false
    }
  }

  return (
    <FormProvider {...form}>
      <PendingContext.Provider value={pending}>
        <form
          {...formProps}
          dir={formProps.dir ?? localized.dir}
          lang={formProps.lang ?? localized.locale}
          noValidate
          aria-busy={pending || undefined}
          onSubmit={submit}
          onReset={(event) => {
            event.preventDefault()
            if (!pending && !submitting.current) {
              setFocusPath(null)
              reset()
            }
          }}
        >
          {rootError ? (
            <p
              role="alert"
              data-slot="form-kit-error"
              className="text-sm text-destructive"
            >
              {localized.text(rootError)}
            </p>
          ) : null}
          {typeof children === "function" ? children(form) : children}
        </form>
      </PendingContext.Provider>
    </FormProvider>
  )
}

type SubmitProps = Omit<ComponentProps<typeof Button>, "type" | "children"> & {
  children?: ReactNode
  pendingChildren?: ReactNode
}

function FormKitSubmit({
  children,
  pendingChildren,
  disabled,
  ...props
}: SubmitProps) {
  const pending = useFormKitPending()
  const localized = useFormKitLocalization()
  return (
    <Button
      {...props}
      type="submit"
      disabled={disabled || pending}
      aria-busy={pending || undefined}
    >
      {pending
        ? pendingChildren === undefined
          ? localized.message("form.submitting")
          : localized.text(pendingChildren)
        : children === undefined
          ? localized.message("form.submit")
          : localized.text(children)}
    </Button>
  )
}

type ResetProps = Omit<ComponentProps<typeof Button>, "type">

function FormKitReset({ children, disabled, ...props }: ResetProps) {
  const pending = useFormKitPending()
  const localized = useFormKitLocalization()
  return (
    <Button
      variant="outline"
      {...props}
      type="reset"
      disabled={disabled || pending}
    >
      {children === undefined
        ? localized.message("form.reset")
        : localized.text(children)}
    </Button>
  )
}

function FormKitActions(props: ComponentProps<"div">) {
  return <div data-slot="form-kit-actions" {...props} />
}

/** Bind any controlled field without importing its implementation or schema. */
function bindField<Value>(
  {
    field,
    fieldState,
  }: {
    field: {
      name: string
      value: Value
      onChange: (value: NoInfer<Value>) => void
      onBlur: () => void
      ref: (element: HTMLElement | null) => void
      disabled?: boolean | undefined
    }
    fieldState: ControllerFieldState
  },
  pending = false
) {
  return {
    name: field.name,
    value: field.value,
    onValueChange: field.onChange,
    onBlur: field.onBlur,
    ref: field.ref,
    error: fieldState.error?.message,
    ...(pending || field.disabled ? { disabled: true } : {}),
  }
}
export const FormKit = Object.assign(FormKitRoot, {
  bindField,
  Field: Controller,
  Actions: FormKitActions,
  Submit: FormKitSubmit,
  Reset: FormKitReset,
})
