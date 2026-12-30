"use client"

import type { BeforeSendMiddleware } from "@vercel/speed-insights"
import { SpeedInsights } from "@vercel/speed-insights/next"
import { usePathname } from "next/navigation"
import {
  browserAllowsPublicTelemetry,
  sanitizePublicTelemetryUrl,
} from "./analytics.public-policy"

const beforeSend: BeforeSendMiddleware = (event) => {
  if (!browserAllowsPublicTelemetry()) return null
  const url = sanitizePublicTelemetryUrl(event.url)
  return url ? { ...event, url, route: new URL(url).pathname } : null
}

/** Consent-gated Core Web Vitals for explicit public marketing pages. */
export function VercelSpeedInsights() {
  const pathname = usePathname()
  if (
    !pathname ||
    !sanitizePublicTelemetryUrl(pathname) ||
    !browserAllowsPublicTelemetry()
  )
    return null
  return <SpeedInsights beforeSend={beforeSend} debug={false} />
}
