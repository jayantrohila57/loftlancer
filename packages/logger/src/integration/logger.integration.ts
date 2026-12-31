import { AsyncLocalStorage } from "node:async_hooks"
import type { Writable } from "node:stream"
import type { Span } from "@opentelemetry/api"
import { SpanStatusCode, trace } from "@opentelemetry/api"
import { withSpan } from "@packages/observability"
import pino from "pino"
import type {
  LogContext,
  LogFields,
  Logger,
  LogLevel,
} from "../types/logger.types"
import { safeEventName, safeFields } from "../utils/logger.fields"
import {
  formatDevLogFields,
  formatRuntimeDevLine,
  isDevLogging,
  runtimeLogFields,
} from "../utils/logger.format"

const logContext = new AsyncLocalStorage<LogContext>()
export function runWithLogContext<T>(
  context: LogContext,
  callback: () => T
): T {
  return logContext.run(
    { ...logContext.getStore(), ...safeFields(context) },
    callback
  )
}
export function getLogContext(): LogContext | undefined {
  return logContext.getStore()
}

/** Only generated trace metadata; no headers or identifiers from request data. */
function currentTraceFields(): LogContext {
  const active = trace.getActiveSpan()?.spanContext()
  return active
    ? safeFields({ traceId: active.traceId, spanId: active.spanId })
    : {}
}

/** Correlate a single operational span with server logs. Context comes only from
 * generated identifiers and explicitly allowlisted developer labels. */
export function withLoggedOperation<T>(
  name: string,
  context: LogFields,
  callback: (span: Span) => Promise<T> | T
): Promise<T> {
  const existing = getLogContext()
  const requestId = existing?.requestId ?? crypto.randomUUID()
  const correlationId = existing?.correlationId ?? requestId
  const fields = safeFields({ ...context, requestId, correlationId })
  return runWithLogContext(fields, () =>
    withSpan(name, callback, {
      attributes: {
        "app.name": fields.app ?? "loftlancer",
        "app.module": fields.module ?? "server",
        "app.procedure": fields.procedure ?? name,
        "app.request_id": requestId,
        "app.correlation_id": correlationId,
      },
    })
  )
}

export function withRequestLogging(
  app: string,
  route: string,
  handler: (request: Request) => Response | Promise<Response>
): (request: Request) => Promise<Response> {
  return async (request) => {
    return withLoggedOperation(
      app === "auth" ? "auth.request" : "app.request",
      { app, procedure: route },
      async (span) => {
        const started = Date.now()
        logger.info("api.started", {
          procedure: route,
          httpMethod: request.method,
        })
        try {
          const response = await handler(request)
          span.setAttribute("http.response.status_code", response.status)
          if (response.status >= 500)
            span.setStatus({ code: SpanStatusCode.ERROR })
          span.setAttribute(
            "app.outcome",
            response.status >= 500
              ? "error"
              : response.status >= 400
                ? "failed"
                : "success"
          )
          const fields: LogFields = {
            procedure: route,
            httpMethod: request.method,
            statusCode: response.status,
            durationMs: Date.now() - started,
            outcome:
              response.status >= 500
                ? "error"
                : response.status >= 400
                  ? "failed"
                  : "success",
          }
          if (response.status >= 500) logger.error("api.completed", fields)
          else if (response.status >= 400) logger.warn("api.completed", fields)
          else logger.info("api.completed", fields)
          return response
        } catch (error) {
          logger.error("api.failed", {
            procedure: route,
            httpMethod: request.method,
            outcome: "error",
            errorCode: "INTERNAL_ERROR",
            durationMs: Date.now() - started,
          })
          throw error
        }
      }
    )
  }
}

/** Pino JSON -> native console method for Vercel severity. No external log sink. */
function writeConsoleLine(line: string): void {
  const entry = JSON.parse(line) as LogFields & {
    level: LogLevel
    message: string
    timestamp: string
  }
  const emit =
    entry.level === "error"
      ? console.error
      : entry.level === "warn"
        ? console.warn
        : entry.level === "debug"
          ? console.debug
          : console.info
  if (isDevLogging()) {
    const fields = runtimeLogFields(entry)
    const message = formatRuntimeDevLine(
      entry.level,
      entry.message,
      entry.timestamp
    )
    if (Object.keys(fields).length > 0)
      emit(message, formatDevLogFields(fields))
    else emit(message)
  } else emit(line.trimEnd())
}

/** Server-only Pino structured logging; fields/event allowlisted before transport. */
export function createLogger(
  options: { level?: LogLevel; stream?: Writable; context?: LogContext } = {}
): Logger {
  const destination = options.stream ?? { write: writeConsoleLine }
  const backend = pino(
    {
      // Opt-in debug verbosity only; essential info/warn/error never disabled.
      level:
        options.level ??
        (process.env.OBSERVABILITY_LOG_DETAIL_ENABLED === "1"
          ? "debug"
          : "info"),
      base: null,
      messageKey: "message",
      timestamp: () => `,"timestamp":"${new Date().toISOString()}"`,
      formatters: { level: (label) => ({ level: label }) },
      redact: {
        paths: [
          "err",
          "error",
          "req",
          "res",
          "body",
          "headers",
          "query",
          "input",
          "output",
          "password",
          "token",
          "authorization",
          "cookie",
        ],
        remove: true,
      },
    },
    destination
  )
  function scoped(context: LogContext): Logger {
    const log = (level: LogLevel, event: string, fields: LogFields = {}) => {
      const entry = safeFields({
        ...context,
        ...fields,
        ...logContext.getStore(),
        traceId: undefined,
        spanId: undefined,
        ...currentTraceFields(),
      })
      backend[level](entry, safeEventName(event))
    }
    return {
      child: (more) => scoped(safeFields({ ...context, ...more })),
      error: (event, fields) => log("error", event, fields),
      warn: (event, fields) => log("warn", event, fields),
      info: (event, fields) => log("info", event, fields),
      debug: (event, fields) => log("debug", event, fields),
    }
  }
  return scoped(safeFields(options.context ?? {}))
}
export const logger = createLogger()
export function logRequestError(
  app: string,
  error: unknown,
  context: { routeType: "render" | "route" | "action" | "proxy" },
  target: Logger = logger
): void {
  const digest =
    typeof error === "object" && error !== null && "digest" in error
      ? error.digest
      : undefined
  target.error("request.unhandled_error", {
    app,
    outcome: "error",
    errorCode: "NEXT_REQUEST_ERROR",
    errorDigest: typeof digest === "string" ? digest : undefined,
    routeType: context.routeType,
  })
}

export { emitOperationalMetric } from "@packages/observability/metrics-server"
