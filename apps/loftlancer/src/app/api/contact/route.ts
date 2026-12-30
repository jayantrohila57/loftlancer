import { serverEnv } from "@packages/t3-env/server"
import { processWebContactForm } from "../../../../../../surfaces/web/src/shared/contact/web-contact.service.server"

const maxBodyBytes = 24 * 1024

function response(code: string, status: number) {
  return Response.json(
    { status: "error", code },
    {
      status,
      headers: { "Cache-Control": "no-store" },
    }
  )
}

async function readContactObject(request: Request): Promise<unknown> {
  if (!request.body) throw new Error("missing body")
  const reader = request.body.getReader()
  const decoder = new TextDecoder("utf-8", { fatal: true })
  let bytes = 0
  let text = ""
  try {
    for (;;) {
      const chunk = await reader.read()
      if (chunk.done) break
      bytes += chunk.value.byteLength
      if (bytes > maxBodyBytes) {
        await reader.cancel()
        throw new Error("body exceeded size")
      }
      text += decoder.decode(chunk.value, { stream: true })
    }
    text += decoder.decode()
    return JSON.parse(text)
  } finally {
    reader.releaseLock()
  }
}

function toFormData(input: unknown): FormData | null {
  if (!input || typeof input !== "object" || Array.isArray(input)) return null
  const value = input as Record<string, unknown>
  const keys = ["name", "email", "topic", "message", "companyWebsite"] as const
  if (keys.some((key) => typeof value[key] !== "string")) return null
  if (typeof value.consent !== "boolean") return null
  const data = new FormData()
  for (const key of keys) data.set(key, value[key] as string)
  if (value.consent) data.set("consent", "on")
  return data
}

/** Public same-origin contact transport; original validation/rate limit/email handler remains canonical. */
export async function POST(request: Request) {
  const allowed = new URL(serverEnv.WEB_APP_URL ?? serverEnv.APP_PUBLIC_URL)
    .origin
  if (request.headers.get("origin") !== allowed) {
    return response("invalidOrigin", 403)
  }
  const contentType = request.headers
    .get("content-type")
    ?.split(";", 1)[0]
    ?.trim()
    .toLowerCase()
  if (contentType !== "application/json") {
    return response("validation", 415)
  }
  const contentLength = Number(request.headers.get("content-length") ?? 0)
  if (!Number.isFinite(contentLength) || contentLength > maxBodyBytes) {
    return response("validation", 413)
  }
  if (
    serverEnv.NODE_ENV === "production" &&
    (!serverEnv.UPSTASH_REDIS_REST_URL || !serverEnv.UPSTASH_REDIS_REST_TOKEN)
  ) {
    return response("sendFailed", 503)
  }
  let data: FormData | null
  try {
    data = toFormData(await readContactObject(request))
  } catch {
    return response("validation", 400)
  }
  if (!data) return response("validation", 400)
  try {
    const result = await processWebContactForm({ status: "idle" }, data)
    if (result.status === "error") {
      return response(
        result.code,
        result.code === "rateLimited"
          ? 429
          : result.code === "validation"
            ? 400
            : 503
      )
    }
    return Response.json(result, { headers: { "Cache-Control": "no-store" } })
  } catch {
    return response("sendFailed", 503)
  }
}
