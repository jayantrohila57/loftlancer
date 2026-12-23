import {
  pgTable,
  primaryKey,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/pg-core"

import { user } from "./auth.schema"

/** Per-user personal account onboarding (Auth app), independent of Studio onboarding. */
export const accountOnboarding = pgTable("account_onboarding", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  dismissedAt: timestamp("dismissed_at", { withTimezone: true }),
  completedAt: timestamp("completed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
})

export const accountOnboardingStepStatus = ["completed", "skipped"] as const
export type AccountOnboardingStepStatus =
  (typeof accountOnboardingStepStatus)[number]

export const accountOnboardingStepResolution = ["auto", "explicit"] as const
export type AccountOnboardingStepResolution =
  (typeof accountOnboardingStepResolution)[number]

/** Recorded step outcomes; skipped vs completed are distinct. */
export const accountOnboardingSteps = pgTable(
  "account_onboarding_steps",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    stepId: varchar("step_id", { length: 64 }).notNull(),
    status: varchar("status", { length: 16 })
      .notNull()
      .$type<AccountOnboardingStepStatus>(),
    resolution: varchar("resolution", { length: 16 })
      .notNull()
      .$type<AccountOnboardingStepResolution>(),
    recordedAt: timestamp("recorded_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.stepId] })]
)
