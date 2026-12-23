import { serviceResponseSchema } from "@packages/orpc"
import { z } from "zod"

import {
  ACCOUNT_ONBOARDING_STEP_IDS,
  isAccountOnboardingStepId,
} from "../constants/account-onboarding.steps"

export const accountOnboardingStepIdSchema = z
  .string()
  .refine(isAccountOnboardingStepId, "Unknown onboarding step.")

const stepIdEnum = z.enum(
  ACCOUNT_ONBOARDING_STEP_IDS as unknown as [
    (typeof ACCOUNT_ONBOARDING_STEP_IDS)[number],
    ...(typeof ACCOUNT_ONBOARDING_STEP_IDS)[number][],
  ]
)

export const accountOnboardingStepViewSchema = z
  .object({
    id: stepIdEnum,
    state: z.enum(["open", "completed", "skipped"]),
    resolution: z.enum(["auto", "explicit"]).nullable(),
    canSkip: z.boolean(),
    href: z.string(),
    recordedAt: z.string().nullable(),
  })
  .strict()

export const accountOnboardingProgressSchema = z
  .object({
    visible: z.boolean(),
    dismissed: z.boolean(),
    finished: z.boolean(),
    completedAt: z.string().nullable(),
    dismissedAt: z.string().nullable(),
    resolvedCount: z.number().int().nonnegative(),
    totalCount: z.number().int().positive(),
    steps: z.array(accountOnboardingStepViewSchema),
  })
  .strict()

export const accountOnboardingProgressResponseSchema = serviceResponseSchema(
  accountOnboardingProgressSchema
)

export const accountOnboardingStepMutationInputSchema = z
  .object({
    stepId: accountOnboardingStepIdSchema,
  })
  .strict()
