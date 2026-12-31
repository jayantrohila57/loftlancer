import { runWithDbExecutor } from "@packages/drizzle"
import { logger, withRequestLogging } from "@packages/logger/server"
import { toNextJsHandler } from "better-auth/next-js"
import { logFailedSignIn } from "./better-auth.failed-sign-in"
import {
  runWithOrgAuthActor,
  runWithOrgCreateCommitQueue,
} from "./better-auth.org-request-context"
import { getTrustedAuthOrigins } from "./better-auth.origins"
import { resolveAuthApiPaths, resolveAuthAppUrl } from "./better-auth.paths"
import { requireAuthDatabase } from "./better-auth.requirements"
import { createAuth, getAuth } from "./better-auth.server"
import { getSessionUserIdFromRequest } from "./better-auth.session-user"

function withAppBasePathOnRequest(request: Request): Request {
  const authAppUrl = resolveAuthAppUrl()
  const appBasePath = authAppUrl.pathname.replace(/\/$/, "")
  if (!appBasePath) {
    return request
  }

  const url = new URL(request.url)
  if (url.pathname.startsWith(appBasePath)) {
    return request
  }

  url.pathname = `${appBasePath}${url.pathname}`
  return new Request(url, request)
}

function corsHeaders(request: Request): Headers {
  const headers = new Headers({ Vary: "Origin" })
  const origin = request.headers.get("origin")
  if (origin && getTrustedAuthOrigins().includes(origin)) {
    headers.set("Access-Control-Allow-Origin", origin)
    headers.set("Access-Control-Allow-Credentials", "true")
  }
  return headers
}

function withCors(response: Response, request: Request): Response {
  const headers = new Headers(response.headers)
  const allowedOrigin = corsHeaders(request).get("Access-Control-Allow-Origin")
  headers.append("Vary", "Origin")
  if (allowedOrigin) {
    headers.set("Access-Control-Allow-Origin", allowedOrigin)
    headers.set("Access-Control-Allow-Credentials", "true")
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  })
}

class RejectedOrganizationCreate extends Error {
  constructor(readonly response: Response) {
    super("Organization create was rejected")
  }
}

/** Hold the quota row lock through Better Auth's actual organization and owner
 * membership inserts. The provider/observability hooks run after commit. */
async function handleAtomicOrganizationCreate(
  request: Request
): Promise<Response> {
  const queue: (() => Promise<void>)[] = []
  let response: Response
  try {
    response = await requireAuthDatabase().transaction((tx) =>
      runWithDbExecutor(tx, () =>
        runWithOrgCreateCommitQueue(queue, async () => {
          const result = await createAuth(tx).handler(request)
          // Better Auth maps API errors into responses. Roll back those writes too.
          if (!result.ok) throw new RejectedOrganizationCreate(result)
          return result
        })
      )
    )
  } catch (error) {
    if (error instanceof RejectedOrganizationCreate) return error.response
    logger.error("organization.create.transaction_failed", {
      app: "auth",
      module: "org",
      outcome: "error",
      errorCode: "organization_create_transaction_failed",
    })
    return Response.json(
      {
        code: "ORGANIZATION_CREATE_FAILED",
        message: "Could not create organization.",
      },
      { status: 500 }
    )
  }

  for (const afterCommit of queue) {
    try {
      await afterCommit()
    } catch {
      logger.error("organization.create.after_commit_failed", {
        app: "auth",
        module: "org",
        outcome: "error",
        errorCode: "organization_create_after_commit_failed",
      })
    }
  }
  return response
}

export function createAuthRouteHandlers() {
  const { GET, POST } = toNextJsHandler(getAuth())

  return {
    GET: withRequestLogging("auth", "auth", async (request) => {
      const actorUserId = await getSessionUserIdFromRequest(request)
      const response = await runWithOrgAuthActor(actorUserId, () =>
        GET(withAppBasePathOnRequest(request))
      )
      logFailedSignIn(request, response)
      return withCors(response, request)
    }),
    POST: withRequestLogging("auth", "auth", async (request) => {
      const actorUserId = await getSessionUserIdFromRequest(request)
      const normalized = withAppBasePathOnRequest(request)
      const path = new URL(normalized.url).pathname.replace(/\/+$/, "")
      const isOrgCreate =
        path === `${resolveAuthApiPaths().basePath}/organization/create`
      const response = await runWithOrgAuthActor(actorUserId, () =>
        isOrgCreate && actorUserId
          ? handleAtomicOrganizationCreate(normalized)
          : POST(normalized)
      )
      logFailedSignIn(request, response)
      return withCors(response, request)
    }),
    OPTIONS: withRequestLogging("auth", "auth", (request) => {
      const headers = corsHeaders(request)
      if (!headers.has("Access-Control-Allow-Origin"))
        return new Response(null, { status: 403, headers })
      headers.set("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
      headers.set("Access-Control-Allow-Headers", "Content-Type, Authorization")
      return new Response(null, { status: 204, headers })
    }),
  }
}
