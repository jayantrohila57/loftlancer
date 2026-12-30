export const SURFACE_HEADER = "x-loftlancer-surface"
export const AUTH_RETURN_TO_HEADER = "x-auth-return-to-path"
export const LOCALES = ["en-us", "en-in", "es-es"] as const
export type Locale = (typeof LOCALES)[number]
export type Surface = "web" | "auth" | "studio"

export function isLocale(value: string | undefined): value is Locale {
  return LOCALES.some((locale) => locale === value)
}

export function readSurface(pathname: string): {
  surface: Surface
  base: "" | "/auth" | "/studio"
  remainder: string
  locale?: Locale
} {
  const first = pathname.split("/")[1]
  const surface = first === "auth" || first === "studio" ? first : "web"
  const base = surface === "web" ? "" : surface === "auth" ? "/auth" : "/studio"
  const remainder = pathname.slice(base.length) || "/"
  const localeSegment = remainder.split("/")[1]
  return {
    surface,
    base,
    remainder,
    locale: isLocale(localeSegment) ? localeSegment : undefined,
  }
}

export function chooseLocale(
  cookie: string | undefined,
  acceptLanguage: string | null
): Locale {
  if (isLocale(cookie)) return cookie
  if (acceptLanguage) {
    const candidates = acceptLanguage
      .split(",")
      .map((part) => {
        const [code, quality] = part.trim().toLowerCase().split(";q=")
        return { code, quality: quality === undefined ? 1 : Number(quality) }
      })
      .filter((candidate) => candidate.quality > 0)
      .sort((a, b) => b.quality - a.quality)
    for (const { code } of candidates) {
      if (isLocale(code)) return code
      if (code?.startsWith("es")) return "es-es"
      if (code?.startsWith("en")) return "en-us"
    }
  }
  return "en-us"
}
