import { logRuntimeRequestError } from "@packages/logger"

/** The consolidated Next app is the only instrumentation entrypoint. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return
  const { initOpenTelemetryServer } = await import(
    "@packages/observability/instrument-server"
  )
  await initOpenTelemetryServer("studio")
}

export async function onRequestError(
  error: unknown,
  _request: unknown,
  context: { routeType: "render" | "route" | "action" | "proxy" }
) {
  // No raw request URL, headers or exception details cross the logging boundary.
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { logRequestError } = await import("@packages/logger/server")
    logRequestError("loftlancer", error, { routeType: context.routeType })
  } else {
    logRuntimeRequestError("loftlancer", error, {
      routeType: context.routeType,
    })
  }
}
