"use client"

import type { BeforeSendEvent } from "@vercel/analytics/next"
import { Analytics } from "@vercel/analytics/next"
import { usePathname } from "next/navigation"
import {
  browserAllowsPublicTelemetry,
  sanitizePublicTelemetryUrl,
} from "./analytics.public-policy"

function beforeSend(event: BeforeSendEvent): BeforeSendEvent | null {
  // No arbitrary custom event properties, even on a public page.
  if (event.type !== "pageview" || !browserAllowsPublicTelemetry()) return null
  const url = sanitizePublicTelemetryUrl(event.url)
  return url ? { type: "pageview", url } : null
}

/** Consent-gated page views for explicit public marketing pages. */
export function VercelWebAnalytics() {
  const pathname = usePathname()
  if (
    !pathname ||
    !sanitizePublicTelemetryUrl(pathname) ||
    !browserAllowsPublicTelemetry()
  )
    return null
  return <Analytics beforeSend={beforeSend} debug={false} mode="production" />
}
