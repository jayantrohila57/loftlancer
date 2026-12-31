import { userSupportTicketStatus } from "@packages/drizzle/schema"
import { serviceResponseSchema } from "@packages/orpc"
import { z } from "zod"

export const supportTicketCategorySchema = z.enum([
  "account",
  "billing",
  "security",
  "technical",
  "other",
])

export const supportTicketCreateSchema = z
  .object({
    category: supportTicketCategorySchema,
    subject: z.string().trim().min(3).max(200),
    message: z.string().trim().min(10).max(8000),
  })
  .strict()

export const supportTicketSummarySchema = z.object({
  id: z.string(),
  category: supportTicketCategorySchema,
  subject: z.string(),
  status: z.enum(userSupportTicketStatus),
  createdAt: z.string(),
  updatedAt: z.string(),
})

export const supportTicketDetailSchema = supportTicketSummarySchema.extend({
  message: z.string(),
})

// Use the same discriminated success/failure envelope as the service. A
// missing or inaccessible ticket has data: null, not undefined.
export const supportTicketListResponseSchema = serviceResponseSchema(
  z.array(supportTicketSummarySchema)
)

export const supportTicketDetailResponseSchema = serviceResponseSchema(
  supportTicketDetailSchema
)

export const supportTicketCreateResponseSchema =
  supportTicketDetailResponseSchema
