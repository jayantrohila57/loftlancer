/** Preserve both the configured Auth origin and its Next.js base path. */
export function storageUploadUrl(authAppUrl: string): string {
  const url = new URL(authAppUrl)
  url.pathname = `${url.pathname.replace(/\/$/, "")}/api/storage/upload`
  url.search = ""
  url.hash = ""
  return url.toString()
}
