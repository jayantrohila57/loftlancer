import { defineRouting } from "next-intl/routing"

import type { I18nRoutingConfig } from "../config/i18n.config"
import { loadI18nRoutingConfig } from "../config/i18n.config"

export function createAppRouting(config: I18nRoutingConfig) {
  const resolved = loadI18nRoutingConfig(config)
  if (resolved.localePathPrefix && resolved.localePrefix !== "always") {
    throw new Error("Scoped locale paths require the always prefix mode")
  }
  const production = process.env.NODE_ENV === "production"
  return defineRouting({
    locales: resolved.locales,
    defaultLocale: resolved.defaultLocale,
    localePrefix: resolved.localePathPrefix
      ? {
          mode: "always",
          prefixes: Object.fromEntries(
            resolved.locales.map((locale) => [
              locale,
              `${resolved.localePathPrefix}/${locale}`,
            ])
          ),
        }
      : resolved.localePrefix,
    localeCookie: {
      secure: production,
    },
  })
}
