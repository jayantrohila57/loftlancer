import { requireSecurityDb } from "@modules/security/server"
import {
  userNotificationPreference,
  userPrivacyConsent,
} from "@packages/drizzle/schema"

/** Record default privacy/notification rows without changing effective preferences. */
export async function acknowledgeDefaultPrivacyPreferences(userId: string) {
  const now = new Date()
  const db = requireSecurityDb()
  await db
    .insert(userPrivacyConsent)
    .values({
      userId,
      marketingEmailEnabled: false,
      analyticsEnabled: false,
      updatedAt: now,
    })
    .onConflictDoNothing()

  await db
    .insert(userNotificationPreference)
    .values({
      userId,
      billingEmailEnabled: true,
      organizationInvitesEnabled: true,
      productEmailEnabled: false,
      updatedAt: now,
    })
    .onConflictDoNothing()
}
