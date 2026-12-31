import type { Span, Tracer } from "@opentelemetry/api"
import { context, SpanStatusCode, trace } from "@opentelemetry/api"
import {
  safeSpanAttributes,
  safeSpanName,
} from "../utils/observability.safe-span"

const DEFAULT_TRACER = "loftlancer"

export function getObservabilityTracer(instrumentationScope?: string): Tracer {
  return trace.getTracer(instrumentationScope ?? DEFAULT_TRACER)
}

export type WithSpanOptions = {
  attributes?: Record<string, string | number | boolean>
  tracer?: Tracer
}

export async function withSpan<T>(
  name: string,
  fn: (span: Span) => Promise<T> | T,
  options: WithSpanOptions = {}
): Promise<T> {
  const tracer = options.tracer ?? getObservabilityTracer()
  return tracer.startActiveSpan(safeSpanName(name), async (span) => {
    if (options.attributes) {
      for (const [key, value] of Object.entries(
        safeSpanAttributes(options.attributes)
      )) {
        if (value !== undefined) span.setAttribute(key, value)
      }
    }
    try {
      const result = await fn(span)
      return result
    } catch (error) {
      // Next navigation uses a thrown redirect sentinel; preserve control flow
      // without presenting expected navigation as an operation failure.
      const digest =
        typeof error === "object" && error !== null && "digest" in error
          ? error.digest
          : undefined
      if (typeof digest !== "string" || !digest.startsWith("NEXT_REDIRECT;")) {
        span.setStatus({ code: SpanStatusCode.ERROR })
        // Never record exception strings, stack traces, or provider payloads.
        span.setAttribute("app.outcome", "error")
      }
      throw error
    } finally {
      span.end()
    }
  })
}

export function runWithObservabilityContext<T>(fn: () => T): T {
  return context.with(context.active(), fn)
}
