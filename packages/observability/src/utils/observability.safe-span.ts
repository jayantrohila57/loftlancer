import type { Attributes } from "@opentelemetry/api"

const names = new Set([
  "app.request",
  "auth.request",
  "rpc.procedure",
  "studio.onboarding.plan",
  "studio.onboarding.starter",
  "studio.onboarding.finish",
  "db.onboarding.starter",
  "db.org.eligibility",
  "db.org.provision",
  "db.org.membership",
  "db.storage.reserve",
  "framework.operation",
])
const identifier = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,95}$/
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function safeSpanName(name: string): string {
  return names.has(name) ? name : "framework.operation"
}

/** Only constant operational labels and generated correlation IDs. Never raw URL,
 * path, headers, database statement, exception details, provider payload or user data. */
export function safeSpanAttributes(attributes: Attributes): Attributes {
  const safe: Attributes = {}
  for (const [key, value] of Object.entries(attributes)) {
    if (
      [
        "app.name",
        "app.module",
        "app.procedure",
        "error.code",
        "next.span_type",
        "db.operation.name",
      ].includes(key) &&
      typeof value === "string" &&
      identifier.test(value)
    )
      safe[key] = value
    else if (
      ["app.request_id", "app.correlation_id"].includes(key) &&
      typeof value === "string" &&
      uuid.test(value)
    )
      safe[key] = value
    else if (
      ["http.method", "http.request.method"].includes(key) &&
      typeof value === "string" &&
      /^(GET|POST|PUT|PATCH|DELETE|OPTIONS|HEAD)$/.test(value)
    )
      safe[key] = value
    else if (
      ["http.status_code", "http.response.status_code"].includes(key) &&
      typeof value === "number" &&
      Number.isInteger(value) &&
      value >= 100 &&
      value <= 599
    )
      safe[key] = value
    else if (
      key === "app.outcome" &&
      ["success", "failed", "denied", "error"].includes(String(value))
    )
      safe[key] = value
  }
  return safe
}
