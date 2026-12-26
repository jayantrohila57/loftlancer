import { createI18nNextPluginForApp } from "@features/i18n/plugin"
import {
  createBaselineSecurityHeaders,
  createSentryBuildOptions,
  readMonorepoAppVersion,
} from "@packages/sentry/next-config"
import { serverEnv } from "@packages/t3-env/server"
import { withSentryConfig } from "@sentry/nextjs/config"
import type { NextConfig } from "next"

const withNextIntl = createI18nNextPluginForApp("web")
const appVersion = readMonorepoAppVersion(process.cwd())

const nextConfig: NextConfig = {
  env: {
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
  async redirects() {
    // Preserve old bookmarks only when the standalone apps are configured.
    // Targets are fixed first-party HTTPS hosts, never user input.
    const standaloneRedirects = [
      {
        source: "/auth/:path*",
        destination: "https://auth.loftlancer.com/auth/:path*",
        enabled:
          serverEnv.BETTER_AUTH_URL === "https://auth.loftlancer.com/auth",
      },
      {
        source: "/studio/:path*",
        destination: "https://studio.loftlancer.com/:path*",
        enabled: serverEnv.STUDIO_APP_URL === "https://studio.loftlancer.com",
      },
      {
        source: "/console/:path*",
        destination: "https://console.loftlancer.com/:path*",
        enabled: serverEnv.CONSOLE_APP_URL === "https://console.loftlancer.com",
      },
    ]
      .filter(({ enabled }) => serverEnv.NODE_ENV === "production" && enabled)
      .map(({ source, destination }) => ({
        source,
        destination,
        permanent: false,
      }))

    return [
      ...standaloneRedirects,
      {
        source: "/:lang/product/website-builder",
        destination: "/:lang/product/planning-workspace",
        permanent: true,
      },
      {
        source: "/:lang/product/cloud-platform",
        destination: "/:lang/product/client-validation",
        permanent: true,
      },
      {
        source: "/:lang/product/analytics",
        destination: "/:lang/product/scope-insights",
        permanent: true,
      },
    ]
  },
  transpilePackages: [
    "@packages/better-auth",
    "@packages/billing",
    "@packages/drizzle",
    "@packages/logger",
    "@packages/posthog",
    "@packages/react-query",
    "@packages/sentry",
    "@packages/t3-env",
    "@packages/ui",
    "@features/font",
    "@features/form",
    "@features/form-kit",
    "@features/field-kit",
    "@features/theme",
    "@features/i18n",
    "@modules/shell",
    "@modules/auth",
    "@packages/resend",
    "@packages/brand",
  ],
}

export default withSentryConfig(
  withNextIntl(nextConfig),
  createSentryBuildOptions(appVersion)
)
