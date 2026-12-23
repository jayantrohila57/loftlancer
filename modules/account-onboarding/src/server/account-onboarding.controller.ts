import { protectedProcedure } from "@modules/security/server/shared/security.procedure"
import { z } from "zod"
import { accountOnboardingRoutes } from "../utils/config/account-onboarding.routes"
import {
  accountOnboardingProgressResponseSchema,
  accountOnboardingStepMutationInputSchema,
} from "../utils/validation/account-onboarding.schema"
import { accountOnboardingService } from "./services/account-onboarding.service"

const emptyInput = z.object({}).strict()

export const accountOnboardingRouter = {
  getProgress: protectedProcedure
    .route(accountOnboardingRoutes.getProgress)
    .input(emptyInput)
    .output(accountOnboardingProgressResponseSchema)
    .handler(async ({ context }) =>
      accountOnboardingProgressResponseSchema.parse(
        await accountOnboardingService.getProgress(context.auth)
      )
    ),
  completeStep: protectedProcedure
    .route(accountOnboardingRoutes.completeStep)
    .input(accountOnboardingStepMutationInputSchema)
    .output(accountOnboardingProgressResponseSchema)
    .handler(async ({ context, input }) =>
      accountOnboardingProgressResponseSchema.parse(
        await accountOnboardingService.completeStep(context.auth, input.stepId)
      )
    ),
  skipStep: protectedProcedure
    .route(accountOnboardingRoutes.skipStep)
    .input(accountOnboardingStepMutationInputSchema)
    .output(accountOnboardingProgressResponseSchema)
    .handler(async ({ context, input }) =>
      accountOnboardingProgressResponseSchema.parse(
        await accountOnboardingService.skipStep(context.auth, input.stepId)
      )
    ),
  dismiss: protectedProcedure
    .route(accountOnboardingRoutes.dismiss)
    .input(emptyInput)
    .output(accountOnboardingProgressResponseSchema)
    .handler(async ({ context }) =>
      accountOnboardingProgressResponseSchema.parse(
        await accountOnboardingService.dismiss(context.auth)
      )
    ),
  resume: protectedProcedure
    .route(accountOnboardingRoutes.resume)
    .input(emptyInput)
    .output(accountOnboardingProgressResponseSchema)
    .handler(async ({ context }) =>
      accountOnboardingProgressResponseSchema.parse(
        await accountOnboardingService.resume(context.auth)
      )
    ),
}
