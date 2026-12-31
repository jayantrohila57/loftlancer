import type { BetterAuthDatabaseHooks as DatabaseHooks } from "@packages/better-auth"
import { APIError } from "@packages/better-auth"

import { profileDisplayNameSchema } from "../../utils/validation/profile.validation.name"

// Public image URLs cannot establish ownership or exclusive Blob use.
// Automatic deletion remains disabled until both can be enforced safely.
export function buildProfileAuthDatabaseHooks(): DatabaseHooks {
  return {
    user: {
      update: {
        before: async (data, context) => {
          if (context?.path !== "/update-user" || data.name === undefined)
            return

          const result = profileDisplayNameSchema.safeParse(data.name)
          if (!result.success) {
            throw APIError.from("BAD_REQUEST", {
              code: "INVALID_DISPLAY_NAME",
              message: "Display name must contain 1–100 characters.",
            })
          }

          return { data: { ...data, name: result.data } }
        },
      },
    },
  }
}
