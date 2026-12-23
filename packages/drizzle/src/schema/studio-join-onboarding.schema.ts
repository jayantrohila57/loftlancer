import { pgTable, text, timestamp } from "drizzle-orm/pg-core"
import { user } from "./auth.schema"
import { organization } from "./organization.schema"

export const studioJoinOnboarding = pgTable("studio_join_onboarding", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  organizationId: text("organization_id").references(() => organization.id, {
    onDelete: "set null",
  }),
  finishedAt: timestamp("finished_at"),
})
