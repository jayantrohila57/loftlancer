import type { Configuration } from "@vercel/otel"
import { registerOTel } from "@vercel/otel"
import {
  safeSpanAttributes,
  safeSpanName,
} from "../utils/observability.safe-span"

type SafeProcessor = Exclude<
  NonNullable<Configuration["spanProcessors"]>[number],
  "auto"
>

/** The pinned Vercel SDK invokes processors synchronously in supplied order.
 * Sanitize framework and custom spans before the built-in exporter sees them.
 * No raw events/status descriptions/links or dynamic span names. */
export function createOperationalSpanProcessor(): SafeProcessor {
  return {
    onStart() {},
    onEnd(span) {
      // The SDK's concrete ended Span fields remain mutable; the interface
      // marks name readonly for consumers. Defensive test covers pinned SDK.
      const writable = span as { name: string }
      writable.name = safeSpanName(span.name)
      const attributes = safeSpanAttributes(span.attributes)
      for (const key of Object.keys(span.attributes))
        delete span.attributes[key]
      Object.assign(span.attributes, attributes)
      span.events.splice(0)
      span.links.splice(0)
      if (span.status.message !== undefined) delete span.status.message
    },
    async forceFlush() {},
    async shutdown() {},
  }
}

const startedKey = Symbol.for("loftlancer.observability.vercel.started")
type GlobalState = typeof globalThis & { [startedKey]?: boolean }

export function isVercelTracingRuntime(): boolean {
  return (
    process.env.VERCEL === "1" &&
    process.env.OBSERVABILITY_TRACING_ENABLED !== "false"
  )
}

/** Vercel owns the sampler and destination; dashboard rules can change without
 * redeploy. Explicit external OTLP overrides are refused. No fetch auto-tracing
 * or outbound context propagation because URLs and metadata may be private. */
export function registerVercelTracing(): void {
  if (!isVercelTracingRuntime()) return
  if (
    process.env.OTEL_EXPORTER_OTLP_ENDPOINT ||
    process.env.OTEL_EXPORTER_OTLP_TRACES_ENDPOINT ||
    process.env.OTEL_EXPORTER_OTLP_HEADERS ||
    process.env.OTEL_EXPORTER_OTLP_TRACES_HEADERS
  )
    return
  const global = globalThis as GlobalState
  if (global[startedKey]) return
  registerOTel({
    serviceName: process.env.VERCEL_PROJECT_NAME || "loftlancer",
    autoDetectResources: false,
    attributesFromHeaders: {},
    instrumentations: [],
    // Preserve Vercel runtime inbound context required for session tracing.
    // No fetch instrumentation or manual outgoing context injection.
    propagators: ["auto"],
    traceSampler: "auto",
    spanProcessors: [createOperationalSpanProcessor(), "auto"],
  })
  global[startedKey] = true
}
