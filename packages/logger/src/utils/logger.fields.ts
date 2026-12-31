import type { LogFields } from "../types/logger.types"

const identifierFields = [
  "app",
  "module",
  "actionId",
  "procedure",
  "errorCode",
  "provider",
  "model",
  "queue",
  "jobKind",
] as const
const uuidFields = ["activityId", "correlationId", "requestId"] as const
const countFields = [
  "inputTokens",
  "outputTokens",
  "totalTokens",
  "attempt",
] as const
const identifier = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,95}$/
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i

/** Log event names are developer-defined identifiers, not arbitrary messages. */
export function safeEventName(event: string): string {
  return identifier.test(event) ? event : "logger.invalid_event"
}

/** Development and production share the operational-only allowlist. Legacy payload
 * fields are deliberately never emitted. No request URLs, queries, raw errors,
 * user/org/document IDs or content. */
export function safeFields(fields: LogFields): LogFields {
  const result: LogFields = {}
  for (const key of identifierFields) {
    const value = fields[key]
    if (typeof value === "string" && identifier.test(value)) result[key] = value
  }
  for (const key of uuidFields) {
    const value = fields[key]
    if (typeof value === "string" && uuid.test(value)) result[key] = value
  }
  for (const key of countFields) {
    const value = fields[key]
    if (typeof value === "number" && Number.isSafeInteger(value) && value >= 0)
      result[key] = value
  }
  if (
    typeof fields.traceId === "string" &&
    /^[0-9a-f]{32}$/.test(fields.traceId) &&
    !/^0+$/.test(fields.traceId)
  )
    result.traceId = fields.traceId
  if (
    typeof fields.spanId === "string" &&
    /^[0-9a-f]{16}$/.test(fields.spanId) &&
    !/^0+$/.test(fields.spanId)
  )
    result.spanId = fields.spanId
  if (
    typeof fields.statusCode === "number" &&
    Number.isInteger(fields.statusCode) &&
    fields.statusCode >= 100 &&
    fields.statusCode <= 599
  )
    result.statusCode = fields.statusCode
  if (
    typeof fields.durationMs === "number" &&
    Number.isFinite(fields.durationMs) &&
    fields.durationMs >= 0
  )
    result.durationMs = fields.durationMs
  if (
    fields.outcome === "success" ||
    fields.outcome === "failed" ||
    fields.outcome === "denied" ||
    fields.outcome === "error"
  )
    result.outcome = fields.outcome
  if (
    typeof fields.errorDigest === "string" &&
    /^\d{1,20}$/.test(fields.errorDigest)
  )
    result.errorDigest = fields.errorDigest
  if (
    fields.routeType === "render" ||
    fields.routeType === "route" ||
    fields.routeType === "action" ||
    fields.routeType === "proxy"
  )
    result.routeType = fields.routeType
  if (
    typeof fields.httpMethod === "string" &&
    /^(GET|POST|PUT|PATCH|DELETE|OPTIONS|HEAD)$/.test(fields.httpMethod)
  )
    result.httpMethod = fields.httpMethod
  return result
}
