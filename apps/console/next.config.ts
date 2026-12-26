import "@packages/t3-env/server"
import { createI18nNextPluginForApp } from "@features/i18n/plugin"
import {
  createBaselineSecurityHeaders,
  createSentryBuildOptions,
  readMonorepoAppVersion,
} from "@packages/sentry/next-config"
import { withSentryConfig } from "@sentry/nextjs/config"
import type { NextConfig } from "next"

import { consoleBasePath } from "./app.config"

const withNextIntl = createI18nNextPluginForApp("console")
const appVersion = readMonorepoAppVersion(process.cwd())

const nextConfig: NextConfig = {
  ...(consoleBasePath ? { basePath: consoleBasePath } : {}),
  env: {
    NEXT_PUBLIC_BASE_PATH: consoleBasePath,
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
    "@features/form-kit",
    "@features/theme",
    "@features/i18n",
    "@packages/orpc",
    "@packages/react-query",
    "@packages/billing",
    "@features/navigation",
    "@features/shell",
  ],
}

export default withSentryConfig(
  withNextIntl(nextConfig),
  createSentryBuildOptions(appVersion)
)
