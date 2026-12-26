"use client"

import type { TextDirection } from "@base-ui/react/direction-provider"
import {
  DirectionProvider,
  useDirection,
} from "@base-ui/react/direction-provider"
import type { ReactNode, RefObject } from "react"
import { createContext, useContext, useEffect, useMemo, useState } from "react"

export const fieldKitMessages = {
  "field.select.placeholder": "Select…",
  "field.select.empty": "No options available.",
  "field.searchable.placeholder": "Search choices…",
  "field.searchable.multiPlaceholder": "Search and select…",
  "field.searchable.empty": "No choices available.",
  "field.searchable.noResults": "No matching choices.",
  "field.searchable.noSelection": "No choices selected.",
  "field.searchable.create": "Create “{label}”",
  "field.searchable.newChoice": "New choice",
  "field.searchable.clear": "Clear",
  "field.searchable.clearAll": "Clear all",
  "field.searchable.remove": "Remove {label}",
  "field.group.required": "Choose at least one option.",
  "field.dateRange.start": "Start date",
  "field.dateRange.end": "End date",
  "field.quarter.year": "Year",
  "field.quarter.label": "Quarter",
  "field.quarter.option": "Q{quarter} · {start}–{end}",
  "field.loading": "Loading…",
} as const

export type FieldKitMessageKey = keyof typeof fieldKitMessages
export type FieldKitMessageValues = Readonly<Record<string, string | number>>
export type FieldKitTranslator = (
  key: string,
  fallback: string,
  values?: FieldKitMessageValues
) => string | undefined
export type FieldKitLocalizationOptions = {
  locale?: string | undefined
  dir?: TextDirection | undefined
  translateCopy?: ((copy: string) => string | undefined) | undefined
  translate?: FieldKitTranslator | undefined
}

const LocalizationContext = createContext<FieldKitLocalizationOptions>({})

export function useFieldKitLocalization(
  overrides?: FieldKitLocalizationOptions
) {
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
  function t(key: string, fallback: string, values?: FieldKitMessageValues) {
    const result = translate?.(key, fallback, values) ?? fallback
    return values
      ? result.replace(/\{([^{}]+)\}/g, (token, name: string) =>
          Object.hasOwn(values, name) ? String(values[name]) : token
        )
      : result
  }
  function message(key: FieldKitMessageKey, values?: FieldKitMessageValues) {
    return t(key, fieldKitMessages[key], values)
  }
  return { locale, dir, translate, translateCopy, t, message, text }
}

/** Context only: FieldShell owns the actual field markup, including portal direction. */
export function FieldKitProvider({
  children,
  ...options
}: FieldKitLocalizationOptions & { children: ReactNode }) {
  const { locale, dir, translate, translateCopy } =
    useFieldKitLocalization(options)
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

/** Synchronize Base UI direction with the closest HTML dir when no option overrides it. */
export function useFieldDirection(
  ref: RefObject<HTMLDivElement | null>,
  explicit: TextDirection | undefined,
  hidden: boolean | undefined
): TextDirection {
  const base = useDirection()
  const [inherited, setInherited] = useState<TextDirection | undefined>(
    undefined
  )
  useEffect(() => {
    if (explicit || hidden) return
    const element = ref.current
    if (!element) return
    function update() {
      if (!element) return
      const ancestor = element.parentElement?.closest("[dir]")
      const declared = ancestor?.getAttribute("dir")
      if (declared === "ltr" || declared === "rtl") {
        setInherited(declared)
      } else {
        const computed = element.ownerDocument.defaultView?.getComputedStyle(
          element.parentElement ?? element
        ).direction
        setInherited(
          ancestor
            ? computed === "rtl"
              ? "rtl"
              : "ltr"
            : computed === "rtl"
              ? "rtl"
              : undefined
        )
      }
    }
    update()
    const observer = new MutationObserver(update)
    for (
      let ancestor = element.parentElement;
      ancestor;
      ancestor = ancestor.parentElement
    ) {
      observer.observe(ancestor, {
        attributes: true,
        attributeFilter: ["dir", "class", "style"],
      })
    }
    return () => observer.disconnect()
  }, [explicit, hidden, ref])
  return explicit ?? inherited ?? base
}
