import { createI18nNextPluginForApp } from "@features/i18n/plugin"
import {
  createSentryBuildOptions,
  readMonorepoAppVersion,
} from "@packages/sentry/next-config"
import { serverEnv } from "@packages/t3-env/server"
import { withSentryConfig } from "@sentry/nextjs/config"
import type { NextConfig } from "next"
import type { Redirect } from "next/dist/lib/load-custom-routes"
import { authBasePath } from "./auth.config"
import { buildAuthMigratedStudioRedirects } from "./src/shared/auth/auth-studio-redirects"

const withNextIntl = createI18nNextPluginForApp("auth")
const appVersion = readMonorepoAppVersion(process.cwd())
const studioOrigin = (
  serverEnv.STUDIO_APP_URL ??
  (serverEnv.NODE_ENV === "production"
    ? new URL("/studio", serverEnv.BETTER_AUTH_URL).toString()
    : "http://localhost:3003")
).replace(/\/$/, "")

const nextConfig: NextConfig = {
  env: {
    NEXT_PUBLIC_APP_VERSION: appVersion,
  },
  basePath: authBasePath,
  cacheComponents: true,
  partialPrefetching: true,
  // OAuth callback URLs contain one-time codes; structured logs omit URLs.
  logging: { incomingRequests: false },
  transpilePackages: [
    "@packages/better-auth",
    "@packages/drizzle",
    "@packages/logger",
    "@packages/sentry",
    "@packages/t3-env",
    "@packages/ui",
    "@features/font",
    "@features/form",
    "@features/theme",
    "@features/i18n",
  ],
  async redirects(): Promise<Redirect[]> {
    return [
      ...(buildAuthMigratedStudioRedirects(studioOrigin) as Redirect[]),
      {
        source: "/:lang/account/security/user-activity",
        destination: "/:lang/account/activity/account",
        permanent: false,
      },
      {
        source: "/:lang/account/security/user-activity/data-management",
        destination: "/:lang/account/activity/data-management",
        permanent: false,
      },
      {
        source: "/:lang/account/security/activity",
        destination: "/:lang/account/activity/security",
        permanent: false,
      },
      {
        source: "/:lang/account/permissions",
        destination: "/:lang/account/security/permissions",
        permanent: false,
      },
      {
        source: "/",
        destination: `${authBasePath}/en-us`,
        permanent: false,
        basePath: false,
      },
    ]
  },
}

export default withSentryConfig(
  withNextIntl(nextConfig),
  createSentryBuildOptions(appVersion)
)
