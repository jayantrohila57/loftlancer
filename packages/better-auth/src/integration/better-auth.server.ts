import { createHash } from "node:crypto"

import * as schema from "@packages/drizzle/schema"
import { serverEnv } from "@packages/t3-env/server"
import { betterAuth } from "better-auth"
import { drizzleAdapter } from "better-auth/adapters/drizzle"

import {
  getConfiguredDatabaseHooks,
  getConfiguredDeleteUser,
} from "./better-auth.configure"
import {
  sendChangeEmailConfirmationDelivery,
  sendVerificationEmailDelivery,
} from "./better-auth.email"
import {
  getAuthCookieDomain,
  getTrustedAuthOrigins,
} from "./better-auth.origins"
import { resolveAuthApiPaths } from "./better-auth.paths"
import { buildAuthPlugins } from "./better-auth.plugins"
import {
  resolveAuthRateLimitOptions,
  resolveAuthSecondaryStorage,
} from "./better-auth.rate-limit"
import {
  requireAuthDatabase,
  requireAuthSecret,
} from "./better-auth.requirements"
import { buildSocialProviders } from "./better-auth.social-providers"
import { createDisposableEmailValidator } from "./better-auth.validate-user"

const globalForAuth = globalThis as unknown as {
  betterAuth: ReturnType<typeof createAuth> | undefined
  betterAuthConfigKey: string | undefined
}

function getAuthConfigKey(): string {
  const redisConfigured = Boolean(
    serverEnv.UPSTASH_REDIS_REST_URL && serverEnv.UPSTASH_REDIS_REST_TOKEN
  )
  // Next.js can reload .env while preserving globalThis during development.
  // Include a digest of configured credentials so the provider registry updates
  // when a provider is enabled, disabled, or rotated without a full restart.
  const providerKey = createHash("sha256")
    .update(
      JSON.stringify([
        serverEnv.GITHUB_CLIENT_ID,
        serverEnv.GITHUB_CLIENT_SECRET,
        serverEnv.GOOGLE_CLIENT_ID,
        serverEnv.GOOGLE_CLIENT_SECRET,
      ])
    )
    .digest("hex")
  return `${serverEnv.BETTER_AUTH_URL}|${serverEnv.DATABASE_URL ?? ""}|${serverEnv.BETTER_AUTH_DEVICE_CLIENT_IDS ?? ""}|${serverEnv.BETTER_AUTH_DEVICE_SCOPES ?? ""}|redis=${redisConfigured ? "1" : "0"}|providers=${providerKey}|cookieDomain=${serverEnv.BETTER_AUTH_COOKIE_DOMAIN ?? ""}|origins=${getTrustedAuthOrigins().join(",")}|mcp-oauth-v1|sso-v1|soft-delete-v2|device-authorization-v1|org-v1|autumn-v1|rate-limit-v1|cookie-cache-v1|email-verification-v1`
}

export function createAuth() {
  const db = requireAuthDatabase()
  const secret = requireAuthSecret()
  const { basePath, baseURL } = resolveAuthApiPaths()
  const secondaryStorage = resolveAuthSecondaryStorage()
  const cookieDomain = getAuthCookieDomain()

  return betterAuth({
    advanced: {
      disableOriginCheck: false,
      ...(cookieDomain
        ? { crossSubDomainCookies: { enabled: true, domain: cookieDomain } }
        : {}),
    },
    // Account session listings use the application DTO; native list returns tokens.
    disabledPaths: ["/token", "/list-sessions"],
    databaseHooks: getConfiguredDatabaseHooks(),
    basePath,
    baseURL,
    trustedOrigins: getTrustedAuthOrigins(),
    database: drizzleAdapter(db, {
      provider: "pg",
      schema,
    }),
    account: {
      accountLinking: {
        enabled: true,
        trustedProviders: ["github", "google"],
      },
    },
    emailVerification: {
      autoSignInAfterVerification: true,
      sendOnSignUp: true,
      sendVerificationEmail: async ({ user, url }, request) => {
        await sendVerificationEmailDelivery({
          email: user.email,
          url,
          request,
        })
      },
    },
    plugins: buildAuthPlugins(),
    secret,
    ...(secondaryStorage ? { secondaryStorage } : {}),
    rateLimit: resolveAuthRateLimitOptions(secondaryStorage),
    session: {
      freshAge: 86_400,
      storeSessionInDatabase: true,
      cookieCache: {
        enabled: true,
        maxAge: 5 * 60,
      },
    },
    verification: secondaryStorage ? { storeInDatabase: true } : undefined,
    socialProviders: buildSocialProviders(),
    user: {
      additionalFields: {
        deletedAt: {
          type: "date",
          required: false,
          input: false,
        },
      },
      changeEmail: {
        enabled: true,
        sendChangeEmailConfirmation: async (
          { user, newEmail, url },
          request
        ) => {
          await sendChangeEmailConfirmationDelivery({
            email: user.email,
            newEmail,
            url,
            request,
          })
        },
      },
      deleteUser: {
        enabled: true,
        ...getConfiguredDeleteUser(),
      },
      validateUserInfo: createDisposableEmailValidator(),
    },
  })
}

export function getAuth() {
  const configKey = getAuthConfigKey()
  if (
    globalForAuth.betterAuth &&
    globalForAuth.betterAuthConfigKey === configKey
  ) {
    return globalForAuth.betterAuth
  }

  const auth = createAuth()
  globalForAuth.betterAuth = auth
  globalForAuth.betterAuthConfigKey = configKey
  return auth
}
