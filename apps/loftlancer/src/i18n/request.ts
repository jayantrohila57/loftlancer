import {
  defaultAppLocale,
  defaultSupportedLocales,
} from "@features/i18n/constants"
import { defaultI18nTimeZone, i18nFormats } from "@features/i18n/formats"
import { getRequestI18nSurface } from "@features/i18n/server"
import { headers } from "next/headers"
import { hasLocale } from "next-intl"
import { getRequestConfig } from "next-intl/server"
import { getAuthCachedMessages } from "@/shared/i18n/auth.i18n.cache"
import { getStudioCachedMessages } from "@/shared/i18n/studio.i18n.cache"
import { getWebCachedMessages } from "@/shared/i18n/web.i18n.cache"
import { SURFACE_HEADER } from "./surface"

// The next-intl request configuration must not initialize each surface's
// navigation/routing bundle: those bundles themselves consume this request
// config. Keep request messages independent so API route modules can load
// without a self-referencing webpack initialization cycle.
const messagesBySurface = {
  auth: getAuthCachedMessages,
  studio: getStudioCachedMessages,
  web: getWebCachedMessages,
} as const

export default getRequestConfig(async ({ requestLocale }) => {
  // The proxy sets this header from the URL. It is presentation-only, never
  // an authorization or tenant identifier.
  const surface =
    getRequestI18nSurface() ?? (await headers()).get(SURFACE_HEADER)
  const key = surface === "auth" || surface === "studio" ? surface : "web"
  const requested = await requestLocale
  const locale = hasLocale(defaultSupportedLocales, requested)
    ? requested
    : defaultAppLocale
  const messages: Record<string, unknown> = await messagesBySurface[key](locale)
  return {
    locale,
    messages,
    formats: i18nFormats,
    timeZone: defaultI18nTimeZone,
  }
})
