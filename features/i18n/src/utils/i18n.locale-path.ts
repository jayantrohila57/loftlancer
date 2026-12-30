/** Build locale-first UI paths without changing non-scoped standalone app roots. */
export function buildLocaleAppPath(
  basePath: string,
  locale: string,
  suffix = ""
): string {
  const base = basePath.replace(/\/+$/, "")
  const tail = suffix.trim()
  const normalized = tail && !/^[/#?]/.test(tail) ? `/${tail}` : tail
  const scoped = /^(.*)\/(auth|studio)$/.exec(base)
  const localeRoot = scoped
    ? `${scoped[1]}/${locale}/${scoped[2]}`
    : `${base}/${locale}`
  return `${localeRoot}${normalized}`
}

/** Use only for browser navigation, email links and UI callbacks, never API endpoints. */
export function buildLocaleAppUrl(
  baseUrl: string,
  locale: string,
  suffix = ""
): string {
  const base = new URL(baseUrl)
  return `${base.origin}${buildLocaleAppPath(base.pathname, locale, suffix)}`
}
