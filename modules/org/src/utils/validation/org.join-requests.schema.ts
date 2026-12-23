import { serviceResponseSchema } from "@packages/orpc"
import { z } from "zod"

export const organizationJoinRequestWithdrawInputSchema = z.object({
  payload: z.object({ requestId: z.string().min(1).max(128) }).strict(),
})
export const organizationJoinRequestWithdrawOutputSchema =
  serviceResponseSchema(z.object({ withdrawn: z.boolean() }))

export const organizationJoinRequestStatusSchema = z.enum([
  "pending",
  "invited",
  "declined",
  "joined",
])

export const organizationJoinSearchInputSchema = z.object({
  query: z
    .object({
      term: z.string().trim().min(2).max(80),
      offset: z.number().int().min(0).optional(),
      type: z.enum(["freelancer", "studio", "agency", "company"]).optional(),
    })
    .strict(),
})

export const organizationJoinSearchOutputSchema = serviceResponseSchema(
  z.object({
    nextOffset: z.number().nullable(),
    counts: z.object({
      all: z.number(),
      freelancer: z.number(),
      studio: z.number(),
      agency: z.number(),
      company: z.number(),
    }),
    organizations: z.array(
      z.object({
        id: z.string(),
        name: z.string(),
        slug: z.string(),
        type: z.enum(["freelancer", "studio", "agency", "company"]).nullable(),
        description: z.string().nullable(),
        requestStatus: organizationJoinRequestStatusSchema.nullable(),
        hasInvitation: z.boolean(),
      })
    ),
  })
)

export const organizationJoinRequestCreateInputSchema = z.object({
  payload: z
    .object({
      organizationId: z.string().trim().min(1).max(128),
      message: z.string().trim().max(500).optional(),
    })
    .strict(),
})

export const organizationJoinRequestCreateOutputSchema = serviceResponseSchema(
  z.object({
    requestId: z.string(),
    status: z.enum(["pending", "invited"]),
  })
)

export const organizationJoinRequestMineInputSchema = z.object({
  query: z
    .object({
      offset: z.number().int().min(0).optional(),
      type: z.enum(["freelancer", "studio", "agency", "company"]).optional(),
    })
    .strict(),
})

export const organizationJoinRequestMineOutputSchema = serviceResponseSchema(
  z.object({
    nextOffset: z.number().nullable(),
    counts: z.object({
      all: z.number(),
      freelancer: z.number(),
      studio: z.number(),
      agency: z.number(),
      company: z.number(),
    }),
    requests: z.array(
      z.object({
        description: z.string().nullable(),
        type: z.enum(["freelancer", "studio", "agency", "company"]).nullable(),
        id: z.string(),
        organizationId: z.string(),
        organizationName: z.string(),
        organizationSlug: z.string(),
        status: organizationJoinRequestStatusSchema,
        createdAt: z.date(),
      })
    ),
  })
)

export const organizationJoinRequestInboxOutputSchema = serviceResponseSchema(
  z.object({
    requests: z.array(
      z.object({
        id: z.string(),
        name: z.string(),
        email: z.string().email(),
        image: z.string().nullable(),
        message: z.string().nullable(),
        createdAt: z.date(),
      })
    ),
  })
)

export const organizationJoinRequestRespondInputSchema = z.object({
  payload: z
    .object({
      requestId: z.string().trim().min(1).max(128),
      decision: z.enum(["approve", "decline"]),
    })
    .strict(),
})

export const organizationJoinRequestRespondOutputSchema = serviceResponseSchema(
  z.object({ status: z.enum(["invited", "declined", "joined"]) })
)
