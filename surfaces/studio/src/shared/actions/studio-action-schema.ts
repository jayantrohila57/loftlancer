import { organizationSetupPatchSchema } from "@modules/org"
import { z } from "zod"

// Shared by Next Server Actions and the explicit HTTP API adapters. All
// security checks are performed in the canonical server services; these input
// schemas reject invalid or extra client-controlled fields before any work.
export const studioActionLang = z.enum(["en-us", "en-in", "es-es"])
export const studioActionId = z.string().min(1).max(256)
export const studioActionLocale = z.object({ lang: studioActionLang }).strict()
export const studioActionScope = z
  .object({
    lang: studioActionLang,
    slug: z.string().min(1).max(48),
    organizationId: studioActionId,
  })
  .strict()

export const studioContinuePlanSchema = studioActionLocale
  .extend({
    planTier: z.enum(["free", "paid"]),
  })
  .strict()

export const studioAcceptedInvitationSchema = studioActionLocale
  .extend({
    invitationId: studioActionId,
  })
  .strict()

export const studioCompleteJoinSchema = studioActionLocale
  .extend({
    organizationId: studioActionId,
  })
  .strict()

export const studioTransferOwnershipSchema = studioActionScope
  .extend({
    targetMemberId: studioActionId,
  })
  .strict()

export const studioSaveProfileSchema = studioActionScope
  .extend({
    patch: organizationSetupPatchSchema,
  })
  .strict()

export const studioListMembersSchema = studioActionScope
  .extend({
    search: z.string().max(200),
    page: z.number().int().min(1).max(10000),
  })
  .strict()

export const studioRespondJoinRequestSchema = studioActionScope
  .extend({
    requestId: studioActionId,
    decision: z.enum(["approve", "decline"]),
  })
  .strict()
