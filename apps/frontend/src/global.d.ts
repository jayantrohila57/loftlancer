import type { i18nFormats } from "@features/i18n/formats"
import type { Locale } from "./i18n/surface"

declare module "next-intl" {
  interface AppConfig {
    Locale: Locale
    Formats: typeof i18nFormats
  }
}
