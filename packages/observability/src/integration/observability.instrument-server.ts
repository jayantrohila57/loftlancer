import { AsyncResource } from "node:async_hooks"
import { OTLPTraceExporter } from "@opentelemetry/exporter-trace-otlp-http"
import { resourceFromAttributes } from "@opentelemetry/resources"
import { NodeSDK } from "@opentelemetry/sdk-node"
import type { SpanExporter } from "@opentelemetry/sdk-trace-base"
import { BatchSpanProcessor } from "@opentelemetry/sdk-trace-base"
import {
  ATTR_DEPLOYMENT_ENVIRONMENT_NAME,
  ATTR_SERVICE_NAME,
} from "@opentelemetry/semantic-conventions"
import {
  isOpenTelemetryTracingActive,
  resolveOpenTelemetryConfig,
} from "../config/observability.config"
import type {
  ObservabilityApp,
  OpenTelemetryServerInitOptions,
} from "../types/observability.types"
import {
  createOperationalSpanProcessor,
  isVercelTracingRuntime,
  registerVercelTracing,
} from "./observability.vercel-server"

export {
  isOpenTelemetryTracingActive,
  isSentryTracingProvider,
  resolveOpenTelemetryConfig,
} from "../config/observability.config"
export type {
  ObservabilityApp,
  OpenTelemetryServerInitOptions,
  TracingProvider,
} from "../types/observability.types"

const SDK_KEY = Symbol.for("packages.observability.nodeSdk")

type GlobalObservability = typeof globalThis & {
  [SDK_KEY]?: NodeSDK
}

function globalSdk(): NodeSDK | undefined {
  return (globalThis as GlobalObservability)[SDK_KEY]
}

function setGlobalSdk(sdk: NodeSDK): void {
  ;(globalThis as GlobalObservability)[SDK_KEY] = sdk
}

/** Node.js `register()` hook — no-op when OTel is not configured or Sentry owns tracing. */
/** When OTLP tracing is active, disable Sentry performance traces to avoid duplicates. */
export function sentryTracingInitExtras():
  | { tracesSampleRate: number; skipOpenTelemetrySetup: true }
  | undefined {
  if (isVercelTracingRuntime() || isOpenTelemetryTracingActive())
    return { tracesSampleRate: 0, skipOpenTelemetrySetup: true }
  return undefined
}

export async function initOpenTelemetryServer(
  app: ObservabilityApp,
  options: OpenTelemetryServerInitOptions = {}
): Promise<void> {
  // Vercel exclusively owns deployed tracing; never start the legacy NodeSDK
  // alongside it. The manual adapter is explicit local-only and kept for QA.
  if (process.env.VERCEL === "1") {
    registerVercelTracing()
    return
  }
  const config = resolveOpenTelemetryConfig(app)
  if (!config.enabled) return
  // Local QA only: do not create a new external trace exporter.
  let url: URL | null = null
  try {
    url = config.otlpTracesUrl ? new URL(config.otlpTracesUrl) : null
  } catch {
    return
  }
  if (!url || !["127.0.0.1", "localhost", "[::1]"].includes(url.hostname))
    return
  if (globalSdk()) return

  if (options.beforeSdkStart) {
    const proceed = await options.beforeSdkStart()
    if (!proceed) return
  }

  const exporter = new OTLPTraceExporter({
    url: config.otlpTracesUrl,
    headers: config.otlpHeaders,
  })

  // BatchSpanProcessor timers can inherit Next's prerender AsyncLocalStorage
  // when a framework span ends. Detach the local export transport from request
  // rendering, so its clock/network housekeeping cannot influence rendering.
  const exportResource = new AsyncResource("LoftlancerLocalTraceExporter")
  const detachedExporter: SpanExporter = {
    export: (spans, callback) =>
      exportResource.runInAsyncScope(() => exporter.export(spans, callback)),
    forceFlush: () =>
      exportResource.runInAsyncScope(() => exporter.forceFlush()),
    shutdown: async () => {
      try {
        await exportResource.runInAsyncScope(() => exporter.shutdown())
      } finally {
        exportResource.emitDestroy()
      }
    },
  }

  const sdk = new NodeSDK({
    resource: resourceFromAttributes({
      [ATTR_SERVICE_NAME]: config.serviceName,
      [ATTR_DEPLOYMENT_ENVIRONMENT_NAME]: config.environment,
      app: app,
    }),
    spanProcessors: [
      createOperationalSpanProcessor(),
      new BatchSpanProcessor(detachedExporter),
    ],
    instrumentations: options.instrumentations ?? [],
  })

  options.configureSdk?.(sdk)
  sdk.start()
  setGlobalSdk(sdk)

  const shutdown = () => {
    void sdk.shutdown()
  }
  process.once("SIGTERM", shutdown)
  process.once("beforeExit", shutdown)
}
