import { serviceResponseSchema } from "@packages/orpc"
import { z } from "zod"

// PostgreSQL integer storage bounds are also enforced on user input.
export const AI_MONTHLY_CAP_MAX = 2_147_483_647
export const aiUsageMonthlyCapCreditsSchema = z
  .number()
  .int()
  .positive()
  .max(AI_MONTHLY_CAP_MAX)

export const aiUsageMonthlyCapCreditsFromInput = (
  value: string
): number | null => {
  const parsed = aiUsageMonthlyCapCreditsSchema.safeParse(Number(value))
  return parsed.success ? parsed.data : null
}

export const aiUsageLimitsAlertsDataSchema = z.object({
  organizationId: z.string(),
  isOrgOwner: z.boolean(),
  emailDeliveryAvailable: z.boolean(),
  alertLowBalanceEnabled: z.boolean(),
  alertVeryLowBalanceEnabled: z.boolean(),
  alertDepletedEnabled: z.boolean(),
  monthlySpendCapEnabled: z.boolean(),
  monthlySpendCapCredits: aiUsageMonthlyCapCreditsSchema.nullable(),
  presetLabels: z.object({
    lowBalance: z.string(),
    veryLowBalance: z.string(),
    depleted: z.string(),
  }),
  updatedAt: z.string().nullable(),
})

export const aiUsageLimitsAlertsOutputSchema = serviceResponseSchema(
  aiUsageLimitsAlertsDataSchema
)

export const aiUsageLimitsAlertsUpdatePayloadSchema = z
  .object({
    alertLowBalanceEnabled: z.boolean().optional(),
    alertVeryLowBalanceEnabled: z.boolean().optional(),
    alertDepletedEnabled: z.boolean().optional(),
    monthlySpendCapEnabled: z.boolean().optional(),
    monthlySpendCapCredits: aiUsageMonthlyCapCreditsSchema
      .nullable()
      .optional(),
  })
  .strict()

export const aiUsageLimitsAlertsUpdateInputSchema = z.object({
  payload: aiUsageLimitsAlertsUpdatePayloadSchema,
})

export const aiUsageLimitsAlertsUpdateOutputSchema = serviceResponseSchema(
  aiUsageLimitsAlertsDataSchema
)
