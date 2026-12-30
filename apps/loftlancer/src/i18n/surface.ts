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
  legacy: boolean
} {
  const parts = pathname.split("/").filter(Boolean)
  const first = parts[0]
  const second = parts[1]
  const canonicalLocale = isLocale(first) ? first : undefined
  const scoped = canonicalLocale ? second : first
  const surface = scoped === "auth" || scoped === "studio" ? scoped : "web"
  const base = surface === "web" ? "" : surface === "auth" ? "/auth" : "/studio"
  const oldLocale = surface !== "web" && isLocale(second) ? second : undefined
  const locale = canonicalLocale ?? oldLocale
  const offset = canonicalLocale
    ? surface === "web"
      ? 1
      : 2
    : surface === "web"
      ? 0
      : oldLocale
        ? 2
        : 1
  return {
    surface,
    base,
    remainder: `/${parts.slice(offset).join("/")}`,
    locale,
    legacy: Boolean(oldLocale),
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
