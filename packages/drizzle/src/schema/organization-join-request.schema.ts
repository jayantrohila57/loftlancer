import {
  index,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from "drizzle-orm/pg-core"
import { user } from "./auth.schema"
import { organization } from "./organization.schema"

export const organizationJoinRequest = pgTable(
  "organization_join_request",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    message: text("message"),
    status: varchar("status", { length: 16 }).default("pending").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    reviewedBy: text("reviewed_by").references(() => user.id, {
      onDelete: "set null",
    }),
  },
  (table) => [
    uniqueIndex("organization_join_request_org_user_uidx").on(
      table.organizationId,
      table.userId
    ),
    index("organization_join_request_org_status_idx").on(
      table.organizationId,
      table.status
    ),
    index("organization_join_request_user_created_idx").on(
      table.userId,
      table.createdAt
    ),
  ]
)
