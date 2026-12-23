/** Only the Auth request origin and the configured Studio origin may upload. */
export function storageUploadCorsHeaders(
  request: Request,
  studioAppUrl?: string
): Headers {
  const headers = new Headers({ Vary: "Origin", "Cache-Control": "no-store" })
  const origin = request.headers.get("origin")
  const studioOrigin = studioAppUrl ? new URL(studioAppUrl).origin : undefined
  if (
    origin &&
    (origin === new URL(request.url).origin || origin === studioOrigin)
  ) {
    headers.set("Access-Control-Allow-Origin", origin)
    headers.set("Access-Control-Allow-Credentials", "true")
  }
  return headers
}

export function storageUploadPreflight(
  request: Request,
  studioAppUrl?: string
): Response {
  const headers = storageUploadCorsHeaders(request, studioAppUrl)
  headers.set(
    "Vary",
    "Origin, Access-Control-Request-Method, Access-Control-Request-Headers"
  )
  if (
    !headers.has("Access-Control-Allow-Origin") ||
    request.headers.get("access-control-request-method") !== "POST" ||
    (request.headers.get("access-control-request-headers") ?? "")
      .split(",")
      .some(
        (header) =>
          header.trim() && header.trim().toLowerCase() !== "content-type"
      )
  ) {
    return new Response(null, { status: 403, headers })
  }
  headers.set("Access-Control-Allow-Methods", "POST, OPTIONS")
  headers.set("Access-Control-Allow-Headers", "content-type")
  headers.set("Access-Control-Max-Age", "600")
  return new Response(null, { status: 204, headers })
}

export async function withStorageUploadCors(
  request: Request,
  handle: (request: Request) => Promise<Response>,
  studioAppUrl?: string
): Promise<Response> {
  const headers = storageUploadCorsHeaders(request, studioAppUrl)
  if (!headers.has("Access-Control-Allow-Origin")) {
    return Response.json(
      { error: "Invalid request origin." },
      { status: 403, headers }
    )
  }
  const response = await handle(request)
  for (const [key, value] of headers) response.headers.set(key, value)
  return response
}
