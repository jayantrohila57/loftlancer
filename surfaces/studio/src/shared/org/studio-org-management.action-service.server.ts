import "server-only"

import { organizationSetupPatchSchema } from "@modules/org"
import {
  listOrganizationManagementMembers,
  organizationJoinRequestService,
  saveOrganizationSetupDraft,
  transferOrganizationOwnership,
} from "@modules/org/server"
import { headers } from "next/headers"
import { z } from "zod"
import { requireStudioOrganization } from "@/shared/auth/studio.session"

export async function transferStudioOwnership(input: {
  lang: string
  slug: string
  organizationId: string
  targetMemberId: string
}) {
  const parsed = z
    .object({
      lang: z.enum(["en-us", "en-in", "es-es"]),
      slug: z.string().min(1).max(48),
      organizationId: z.string().min(1).max(256),
      targetMemberId: z.string().min(1).max(256),
    })
    .parse(input)
  const { session, organization } = await requireStudioOrganization(
    parsed.lang,
    parsed.slug,
    { syncActive: false }
  )
  if (organization.id !== parsed.organizationId)
    throw new Error("Organization mismatch.")
  await transferOrganizationOwnership({
    organizationId: organization.id,
    actorUserId: session.user.id,
    targetMemberId: parsed.targetMemberId,
  })
  return { ok: true }
}

export async function saveStudioOrganizationProfile(input: {
  lang: string
  slug: string
  organizationId: string
  patch: unknown
}) {
  const parsed = z
    .object({
      lang: z.enum(["en-us", "en-in", "es-es"]),
      slug: z.string().min(1).max(48),
      organizationId: z.string().min(1).max(256),
      patch: organizationSetupPatchSchema,
    })
    .parse(input)
  const { session, organization } = await requireStudioOrganization(
    parsed.lang,
    parsed.slug,
    { syncActive: false }
  )
  if (organization.id !== parsed.organizationId)
    throw new Error("Organization mismatch.")
  return saveOrganizationSetupDraft({
    organizationId: organization.id,
    actorUserId: session.user.id,
    patch: parsed.patch,
  })
}

export async function listStudioManagementMembers(input: {
  lang: string
  slug: string
  organizationId: string
  search: string
  page: number
}) {
  const parsed = z
    .object({
      lang: z.enum(["en-us", "en-in", "es-es"]),
      slug: z.string().min(1).max(48),
      organizationId: z.string().min(1).max(256),
      search: z.string().max(200),
      page: z.number().int().min(1).max(10000),
    })
    .parse(input)
  const { session, organization } = await requireStudioOrganization(
    parsed.lang,
    parsed.slug,
    { syncActive: false }
  )
  if (organization.id !== parsed.organizationId)
    throw new Error("Organization mismatch.")
  return listOrganizationManagementMembers({
    organizationId: organization.id,
    actorUserId: session.user.id,
    search: parsed.search,
    page: parsed.page,
    pageSize: 25,
  })
}

const joinScope = z.object({
  lang: z.enum(["en-us", "en-in", "es-es"]),
  slug: z.string().min(1).max(48),
  organizationId: z.string().min(1).max(256),
})

export async function listStudioJoinRequests(input: z.input<typeof joinScope>) {
  const parsed = joinScope.parse(input)
  const { organization } = await requireStudioOrganization(
    parsed.lang,
    parsed.slug,
    { syncActive: false }
  )
  if (organization.id !== parsed.organizationId)
    throw new Error("Organization mismatch.")
  return organizationJoinRequestService.inbox({
    organizationId: organization.id,
    role: organization.role,
  })
}

export async function respondStudioJoinRequest(
  input: z.input<typeof joinScope> & {
    requestId: string
    decision: "approve" | "decline"
  }
) {
  const parsed = joinScope
    .extend({
      requestId: z.string().min(1).max(256),
      decision: z.enum(["approve", "decline"]),
    })
    .parse(input)
  const { session, organization } = await requireStudioOrganization(
    parsed.lang,
    parsed.slug,
    { syncActive: false }
  )
  if (organization.id !== parsed.organizationId)
    throw new Error("Organization mismatch.")
  return organizationJoinRequestService.respond({
    organizationId: organization.id,
    reviewerId: session.user.id,
    role: organization.role,
    requestId: parsed.requestId,
    decision: parsed.decision,
    headers: await headers(),
  })
}
