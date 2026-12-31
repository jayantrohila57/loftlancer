import { getAuth } from "@packages/better-auth"
import { logger, withLoggedOperation } from "@packages/logger/server"
import { ORPCError, os } from "@packages/orpc/server"

export const protectedProcedure = os
  .$context<{ headers: Headers; responseHeaders: Headers }>()
  .route({
    spec: (operation) => ({
      ...operation,
      parameters: [
        ...(operation.parameters ?? []),
        {
          name: "Origin",
          in: "header",
          required: true,
          description:
            "The Auth app origin. Browsers send this automatically for POST requests.",
          schema: {
            type: "string",
            format: "uri",
          },
        },
      ],
    }),
  })
  .errors({
    BAD_REQUEST: { message: "Invalid request." },
    UNAUTHORIZED: { message: "Sign in first." },
    FORBIDDEN: { message: "Access denied." },
    SERVICE_UNAVAILABLE: { message: "Service unavailable." },
  })
  .use(async ({ next, path }) => {
    const procedure = path.join(".")
    return withLoggedOperation(
      "rpc.procedure",
      { app: "auth", module: "orpc", procedure },
      async (span) => {
        const started = Date.now()
        logger.info("orpc.started", { procedure })
        try {
          const result = await next()
          span.setAttribute("app.outcome", "success")
          logger.info("orpc.completed", {
            procedure,
            durationMs: Date.now() - started,
          })
          return result
        } catch (error) {
          const code =
            error instanceof ORPCError ? error.code : "INTERNAL_ERROR"
          span.setAttribute("app.outcome", "error")
          span.setAttribute("error.code", code)
          logger.error("orpc.failed", {
            procedure,
            outcome: "error",
            durationMs: Date.now() - started,
            errorCode: code,
          })
          throw error
        }
      }
    )
  })
  .use(async ({ context, next }) => {
    const session = await getAuth().api.getSession({
      headers: context.headers,
      returnHeaders: true,
    })
    for (const cookie of session.headers.getSetCookie())
      context.responseHeaders.append("set-cookie", cookie)
    const auth = session.response
    if (!auth)
      throw new ORPCError("UNAUTHORIZED", { message: "Sign in first." })
    return next({ context: { auth } })
  })
