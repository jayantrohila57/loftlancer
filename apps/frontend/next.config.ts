import {
  createBaselineSecurityHeaders,
  readMonorepoAppVersion,
} from "@packages/sentry/next-config"
import type { NextConfig } from "next"
import createNextIntlPlugin from "next-intl/plugin"
import { buildAuthMigratedStudioRedirects } from "../../surfaces/auth/src/shared/auth/auth-studio-redirects"
import pkg from "./package.json"

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts")
// The compatibility checkpoint runs both services locally. Set the API
// origin server-side when validating a different environment; no user input.
const apiOrigin = (
  process.env.LOFTLANCER_API_ORIGIN ?? "http://127.0.0.1:3010"
).replace(/\/$/, "")

const config: NextConfig = {
  env: {
    NEXT_PUBLIC_UNIFIED_FRONTEND: "true",
    NEXT_PUBLIC_BASE_PATH: "/studio",
    NEXT_PUBLIC_APP_VERSION: readMonorepoAppVersion(process.cwd()),
  },
  // OAuth callbacks can contain one-time authorization codes.
  logging: { incomingRequests: false },
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    cpus: 1,
    webpackBuildWorker: true,
    webpackMemoryOptimizations: true,
  },
  transpilePackages: Object.keys(pkg.dependencies).filter(
    (name) =>
      name.startsWith("@features/") ||
      name.startsWith("@modules/") ||
      name.startsWith("@packages/")
  ),
  async headers() {
    return [
      { source: "/:path*", headers: createBaselineSecurityHeaders() },
      ...["/auth/:path*", "/studio/:path*"].map((source) => ({
        source,
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      })),
    ]
  },
  async redirects() {
    const authAccountRedirects = [
      ["overview", ""],
      ["activity", "/security/user-activity"],
      ["activity/account", "/security/user-activity"],
      ["activity/security", "/security/activity"],
      ["activity/resource", "/security/activity"],
      ["activity/data-management", "/security/user-activity/data-management"],
      ["permissions", "/security/permissions"],
    ] as const
    return [
      // The two original application subdomains now resolve to the canonical
      // frontend. Keep deep links and query strings, including old API URLs,
      // without accepting arbitrary redirect hosts.
      ...(
        [
          ["auth.loftlancer.com", "/auth"],
          ["studio.loftlancer.com", "/studio"],
        ] as const
      ).flatMap(([host, prefix]) => [
        {
          source: `${prefix}/:path*`,
          has: [{ type: "host" as const, value: host }],
          destination: `https://loftlancer.com${prefix}/:path*`,
          permanent: true,
        },
        {
          source: "/:path*",
          has: [{ type: "host" as const, value: host }],
          destination: `https://loftlancer.com${prefix}/:path*`,
          permanent: true,
        },
      ]),
      ...["www.loftlancer.com", "web.loftlancer.com"].map((host) => ({
        source: "/:path*",
        has: [{ type: "host" as const, value: host }],
        destination: "https://loftlancer.com/:path*",
        permanent: true,
      })),
      ...buildAuthMigratedStudioRedirects("/studio").map((rule) => ({
        ...rule,
        source: `/auth${rule.source}`,
      })),
      ...authAccountRedirects.map(([source, destination]) => ({
        source: `/auth/:lang/account/${source}`,
        destination: `/auth/:lang/account${destination}`,
        permanent: true,
      })),
      {
        source: "/auth/:lang/account/help-support/help-center",
        destination: "/:lang/help",
        permanent: true,
      },
      {
        source: "/auth/:lang/account/help-support/help-center/:slug",
        destination: "/:lang/help/:slug",
        permanent: true,
      },
      ...[
        ["website-builder", "planning-workspace"],
        ["cloud-platform", "client-validation"],
        ["analytics", "scope-insights"],
      ].map(([source, destination]) => ({
        source: `/:lang/product/${source}`,
        destination: `/:lang/product/${destination}`,
        permanent: true,
      })),
    ]
  },
  async rewrites() {
    return {
      beforeFiles: [
        { source: "/api/:path*", destination: `${apiOrigin}/api/:path*` },
        {
          source: "/auth/api/:path*",
          destination: `${apiOrigin}/auth/api/:path*`,
        },
        {
          source: "/studio/api/:path*",
          destination: `${apiOrigin}/studio/api/:path*`,
        },
      ],
      afterFiles: [],
      fallback: [],
    }
  },
}

export default withNextIntl(config)
