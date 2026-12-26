import "@packages/t3-env/server"
import { createI18nNextPluginForApp } from "@features/i18n/plugin"
import {
  createBaselineSecurityHeaders,
  createSentryBuildOptions,
  readMonorepoAppVersion,
} from "@packages/sentry/next-config"
import { withSentryConfig } from "@sentry/nextjs/config"
import type { NextConfig } from "next"

import { studioBasePath } from "./app.config"

const withNextIntl = createI18nNextPluginForApp("studio")
const appVersion = readMonorepoAppVersion(process.cwd())

const nextConfig: NextConfig = {
  ...(studioBasePath ? { basePath: studioBasePath } : {}),
  env: {
    NEXT_PUBLIC_BASE_PATH: studioBasePath,
    NEXT_PUBLIC_APP_VERSION: appVersion,
  },
  cacheComponents: true,
  partialPrefetching: true,
  // Release Webpack memory before TypeScript checks on the standard build runner.
  experimental: {
    cpus: 1,
    webpackBuildWorker: true,
    webpackMemoryOptimizations: true,
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: createBaselineSecurityHeaders(),
      },
    ]
  },
  transpilePackages: [
    "@packages/better-auth",
    "@packages/drizzle",
    "@packages/logger",
    "@packages/sentry",
    "@packages/t3-env",
    "@packages/ui",
    "@features/font",
    "@features/form",
    "@features/form-kit",
    "@features/field-kit",
    "@features/theme",
    "@features/i18n",
    "@packages/orpc",
    "@packages/posthog",
    "@packages/react-query",
    "@packages/billing",
    "@modules/billing",
    "@modules/org",
    "@modules/storage",
    "@modules/auth",
    "@modules/activity",
    "@modules/ai-usage",
    "@modules/security",
    "@modules/regional-preferences",
    "@modules/shell",
    "@features/navigation",
    "@features/shell",
  ],
}

export default withSentryConfig(
  withNextIntl(nextConfig),
  createSentryBuildOptions(appVersion)
)
