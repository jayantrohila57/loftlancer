import { createBaselineSecurityHeaders } from "@packages/sentry/next-config"
import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  logging: { incomingRequests: false },
  experimental: {
    cpus: 1,
    webpackBuildWorker: true,
    webpackMemoryOptimizations: true,
  },
  async headers() {
    return [{ source: "/:path*", headers: createBaselineSecurityHeaders() }]
  },
  transpilePackages: [
    "@features/action",
    "@features/command",
    "@features/field-kit",
    "@features/font",
    "@features/form",
    "@features/form-kit",
    "@features/i18n",
    "@features/navigation",
    "@features/shell",
    "@features/theme",
    "@modules/account-onboarding",
    "@modules/ai-usage",
    "@modules/billing",
    "@modules/help",
    "@modules/notifications",
    "@modules/org",
    "@modules/privacy",
    "@modules/shell",
    "@modules/storage",
    "@packages/analytics",
    "@packages/better-auth",
    "@packages/billing",
    "@packages/blob",
    "@packages/brand",
    "@packages/drizzle",
    "@packages/logger",
    "@packages/mcp",
    "@packages/observability",
    "@packages/orpc",
    "@packages/react-query",
    "@packages/sentry",
    "@packages/t3-env",
    "@packages/ui",
  ],
}

export default nextConfig
