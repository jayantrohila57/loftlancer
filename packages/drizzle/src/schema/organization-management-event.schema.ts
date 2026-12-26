import { index, pgTable, text, timestamp } from "drizzle-orm/pg-core"
import { user } from "./auth.schema"
import { organization } from "./organization.schema"

export const ORGANIZATION_MANAGEMENT_ACTIONS = [
  "organization.created",
  "organization.identity.updated",
  "organization.profile.updated",
  "organization.ownership.transferred",
  "organization.member.role.updated",
  "organization.member.removed",
  "organization.invitation.created",
  "organization.invitation.accepted",
  "organization.invitation.declined",
  "organization.invitation.canceled",
  "organization.join_request.approved",
  "organization.join_request.declined",
] as const

export type OrganizationManagementAction =
  (typeof ORGANIZATION_MANAGEMENT_ACTIONS)[number]

export const organizationManagementEvent = pgTable(
  "organization_management_event",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    actorUserId: text("actor_user_id").references(() => user.id, {
      onDelete: "set null",
    }),
    action: text("action", { enum: ORGANIZATION_MANAGEMENT_ACTIONS }).notNull(),
    subjectId: text("subject_id"),
    previousRole: text("previous_role"),
    nextRole: text("next_role"),
    occurredAt: timestamp("occurred_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("organization_management_event_org_time_idx").on(
      table.organizationId,
      table.occurredAt,
      table.id
    ),
  ]
)
