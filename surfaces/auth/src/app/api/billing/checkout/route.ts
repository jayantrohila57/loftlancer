import "@/shared/auth/auth.bootstrap"

import {
  billingStartCheckoutService,
  enforceBillingOrgRateLimit,
  resolveCheckoutOrganization,
} from "@modules/billing/server"
import { getAuth, getTrustedAuthOrigins } from "@packages/better-auth"
import { ORPCError } from "@packages/orpc/server"
import { z } from "zod"
import { billingCorsPreflight, jsonWithCors } from "@/shared/api/auth.cors"
import { isAllowedBillingReturnUrl } from "@/shared/auth/auth.destination"
import { buildStudioLocalePath } from "@/shared/auth/auth-studio-app-url"

const checkoutBodySchema = z.object({
  planId: z.string().min(1).max(128),
  successUrl: z.url(),
  cancelUrl: z.url(),
  returnTo: z.url().optional(),
  locale: z.string().min(2).max(12).optional(),
})

const MAX_CHECKOUT_BODY_BYTES = 16 * 1024
class CheckoutBodyTooLarge extends Error {}

async function readCheckoutJson(request: Request): Promise<unknown> {
  const length = request.headers.get("content-length")
  if (
    length !== null &&
    (!/^\d+$/.test(length) || Number(length) > MAX_CHECKOUT_BODY_BYTES)
  )
    throw new CheckoutBodyTooLarge()
  const reader = request.body?.getReader()
  if (!reader) throw new Error("Missing checkout request body")
  const decoder = new TextDecoder("utf-8", { fatal: true })
  let bytes = 0
  let text = ""
  try {
    for (;;) {
      const chunk = await reader.read()
      if (chunk.done) break
      bytes += chunk.value.byteLength
      if (bytes > MAX_CHECKOUT_BODY_BYTES) throw new CheckoutBodyTooLarge()
      text += decoder.decode(chunk.value, { stream: true })
    }
    return JSON.parse(text + decoder.decode())
  } finally {
    await reader.cancel().catch(() => {})
    reader.releaseLock()
  }
}

export function OPTIONS(request: Request) {
  return billingCorsPreflight(request)
}

export async function POST(request: Request) {
  const origin = request.headers.get("origin")
  if (!origin || !getTrustedAuthOrigins().includes(origin))
    return jsonWithCors(request, { error: "invalid_origin" }, 403)
  const contentType = request.headers
    .get("content-type")
    ?.split(";", 1)[0]
    ?.trim()
    .toLowerCase()
  if (contentType !== "application/json")
    return jsonWithCors(request, { error: "invalid_content_type" }, 415)
  const session = await getAuth().api.getSession({ headers: request.headers })
  if (!session?.user || !session.session) {
    return jsonWithCors(request, { error: "unauthenticated" }, 401)
  }

  let json: unknown
  try {
    json = await readCheckoutJson(request)
  } catch (error) {
    if (error instanceof CheckoutBodyTooLarge)
      return jsonWithCors(request, { error: "body_too_large" }, 413)
    return jsonWithCors(request, { error: "invalid_json" }, 400)
  }

  const parsed = checkoutBodySchema.safeParse(json)
  if (!parsed.success) {
    return jsonWithCors(request, { error: "invalid_body" }, 400)
  }

  const { planId, successUrl, cancelUrl, returnTo, locale } = parsed.data
  if (
    !isAllowedBillingReturnUrl(successUrl) ||
    !isAllowedBillingReturnUrl(cancelUrl) ||
    (returnTo && !isAllowedBillingReturnUrl(returnTo))
  ) {
    return jsonWithCors(request, { error: "invalid_return_url" }, 400)
  }

  const organization = await resolveCheckoutOrganization(session)
  if (!organization.ok) {
    if (organization.code === "database_unavailable") {
      return jsonWithCors(request, { error: organization.code }, 503)
    }
    if (organization.code === "organization_required") {
      const lang = locale ?? "en-us"
      const createUrl = new URL(buildStudioLocalePath(lang, "/onboarding"))
      createUrl.searchParams.set(
        "returnTo",
        returnTo && isAllowedBillingReturnUrl(returnTo) ? returnTo : successUrl
      )
      return jsonWithCors(
        request,
        {
          error: "organization_required",
          createOrganizationUrl: createUrl.toString(),
        },
        409
      )
    }
    if (organization.code === "billing_forbidden") {
      return jsonWithCors(request, { error: "billing_forbidden" }, 403)
    }
    return jsonWithCors(request, { error: organization.code }, 403)
  }

  try {
    await enforceBillingOrgRateLimit(organization.organizationId)
    const result = await billingStartCheckoutService({
      organizationId: organization.organizationId,
      actorUserId: session.user.id,
      planId,
      successUrl,
      cancelUrl,
    })
    if (!result.ok) {
      const status =
        result.code === "invalid_plan" ||
        result.code === "free_plan_no_checkout"
          ? 400
          : 503
      return jsonWithCors(request, { error: result.code }, status)
    }
    return jsonWithCors(request, {
      alreadySubscribed: result.alreadySubscribed,
      paymentUrl: result.paymentUrl,
      planId: result.planId,
      planTier: result.planTier,
      organizationId: result.organizationId,
    })
  } catch (error) {
    if (error instanceof ORPCError && error.code === "TOO_MANY_REQUESTS")
      return jsonWithCors(request, { error: "rate_limited" }, 429)
    return jsonWithCors(request, { error: "checkout_failed" }, 500)
  }
}
