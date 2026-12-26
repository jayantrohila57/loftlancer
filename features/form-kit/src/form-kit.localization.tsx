"use client"

import type { TextDirection } from "@base-ui/react/direction-provider"
import {
  DirectionProvider,
  useDirection,
} from "@base-ui/react/direction-provider"
import type { ReactNode } from "react"
import { createContext, useContext, useMemo } from "react"

export const formKitMessages = {
  "form.submit": "Submit",
  "form.submitting": "Submitting…",
  "form.reset": "Reset",
  "form.error": "Something went wrong. Please try again.",
} as const

export type FormKitMessageKey = keyof typeof formKitMessages
export type FormKitMessageValues = Readonly<Record<string, string | number>>
export type FormKitTranslator = (
  key: string,
  fallback: string,
  values?: FormKitMessageValues
) => string | undefined

export type FormKitLocalizationOptions = {
  locale?: string | undefined
  dir?: TextDirection | undefined
  translateCopy?: ((copy: string) => string | undefined) | undefined
  translate?: FormKitTranslator | undefined
}

const LocalizationContext = createContext<FormKitLocalizationOptions>({})

export function useFormKitLocalization(overrides?: FormKitLocalizationOptions) {
  const inherited = useContext(LocalizationContext)
  const locale = overrides?.locale ?? inherited.locale
  const dir = overrides?.dir ?? inherited.dir
  const translate = overrides?.translate ?? inherited.translate
  const translateCopy = overrides?.translateCopy ?? inherited.translateCopy
  function text<T extends ReactNode>(copy: T): T {
    return (
      typeof copy === "string" ? (translateCopy?.(copy) ?? copy) : copy
    ) as T
  }
  function t(key: string, fallback: string, values?: FormKitMessageValues) {
    const result = translate?.(key, fallback, values) ?? fallback
    return values
      ? result.replace(/\{([^{}]+)\}/g, (token, name: string) =>
          Object.hasOwn(values, name) ? String(values[name]) : token
        )
      : result
  }
  function message(key: FormKitMessageKey, values?: FormKitMessageValues) {
    return t(key, formKitMessages[key], values)
  }
  return { locale, dir, translate, translateCopy, t, message, text }
}

/** Independent from Field Kit and independent from any i18n library. */
export function FormKitProvider({
  children,
  ...options
}: FormKitLocalizationOptions & { children: ReactNode }) {
  const { locale, dir, translate, translateCopy } =
    useFormKitLocalization(options)
  const inheritedDirection = useDirection()
  const configuration = useMemo(
    () => ({ locale, dir, translate, translateCopy }),
    [locale, dir, translate, translateCopy]
  )
  const content = (
    <LocalizationContext.Provider value={configuration}>
      {children}
    </LocalizationContext.Provider>
  )
  return (
    <DirectionProvider direction={dir ?? inheritedDirection}>
      {content}
    </DirectionProvider>
  )
}
