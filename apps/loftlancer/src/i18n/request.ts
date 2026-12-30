import { defaultI18nTimeZone, i18nFormats } from "@features/i18n/formats"
import { getRequestI18nSurface } from "@features/i18n/server"
import { headers } from "next/headers"
import { hasLocale } from "next-intl"
import { getRequestConfig } from "next-intl/server"
import { appI18n as authI18n } from "@/shared/i18n/auth.i18n"
import { appI18n as studioI18n } from "@/shared/i18n/studio.i18n"
import { appI18n as webI18n } from "@/shared/i18n/web.i18n"
import { SURFACE_HEADER } from "./surface"

export default getRequestConfig(async ({ requestLocale }) => {
  // The frontend proxy always replaces this header from the URL. It is a
  // presentation selector, never an authorization or tenant identifier.
  const surface =
    getRequestI18nSurface() ?? (await headers()).get(SURFACE_HEADER)
  const i18n =
    surface === "auth" ? authI18n : surface === "studio" ? studioI18n : webI18n
  const requested = await requestLocale
  const locale = hasLocale(i18n.routing.locales, requested)
    ? requested
    : i18n.routing.defaultLocale

  return {
    locale,
    messages: await i18n.loadMessages(locale),
    formats: i18nFormats,
    timeZone: defaultI18nTimeZone,
  }
})
