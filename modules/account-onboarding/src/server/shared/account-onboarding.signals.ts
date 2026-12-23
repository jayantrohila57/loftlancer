import { requireSecurityDb } from "@modules/security/server"
import {
  activityEvent,
  appearancePreferences,
  regionalPreferences,
  user,
  userActivity,
  userNotificationPreference,
  userPrivacyConsent,
} from "@packages/drizzle/schema"
import { and, eq, inArray } from "drizzle-orm"
import type { AccountOnboardingDerivationSignals } from "../../utils/types/account-onboarding.progress.types"

const privacyActionIds = [
  "privacy.consent.update",
  "notifications.preference.update",
] as const

async function hasUserActivityType(
  userId: string,
  types: readonly string[]
): Promise<boolean> {
  const rows = await requireSecurityDb()
    .select({ id: userActivity.id })
    .from(userActivity)
    .where(
      and(
        eq(userActivity.userId, userId),
        inArray(userActivity.type, [...types])
      )
    )
    .limit(1)
  return rows.length > 0
}

async function hasRegisteredActivityAction(
  userId: string,
  actionIds: readonly string[]
): Promise<boolean> {
  const rows = await requireSecurityDb()
    .select({ activityId: activityEvent.activityId })
    .from(activityEvent)
    .where(
      and(
        eq(activityEvent.ownerUserId, userId),
        inArray(activityEvent.actionId, [...actionIds])
      )
    )
    .limit(1)
  return rows.length > 0
}

function rowHasAnyValue(
  values: readonly (string | null | undefined)[]
): boolean {
  return values.some((value) => value != null && value !== "")
}

export async function loadAccountOnboardingSignals(
  userId: string
): Promise<AccountOnboardingDerivationSignals> {
  const db = requireSecurityDb()

  const [authUser] = await db
    .select({ emailVerified: user.emailVerified })
    .from(user)
    .where(eq(user.id, userId))
    .limit(1)

  const [regional] = await db
    .select()
    .from(regionalPreferences)
    .where(eq(regionalPreferences.userId, userId))
    .limit(1)

  const [appearance] = await db
    .select()
    .from(appearancePreferences)
    .where(eq(appearancePreferences.userId, userId))
    .limit(1)

  const [privacyRow] = await db
    .select({ userId: userPrivacyConsent.userId })
    .from(userPrivacyConsent)
    .where(eq(userPrivacyConsent.userId, userId))
    .limit(1)

  const [notificationRow] = await db
    .select({ userId: userNotificationPreference.userId })
    .from(userNotificationPreference)
    .where(eq(userNotificationPreference.userId, userId))
    .limit(1)

  const profileTouched = await hasUserActivityType(userId, [
    "profile_updated",
    "avatar_updated",
  ])

  const privacyActivity = await hasRegisteredActivityAction(
    userId,
    privacyActionIds
  )

  return {
    emailVerified: authUser?.emailVerified ?? false,
    profileTouched,
    regionalPreferencesSaved: regional
      ? rowHasAnyValue([
          regional.language,
          regional.region,
          regional.timeZone,
          regional.dateStyle,
          regional.hourCycle,
          regional.currency,
          regional.numberGrouping,
          regional.measurementSystem,
        ])
      : false,
    appearancePreferencesSaved: appearance
      ? rowHasAnyValue([
          appearance.theme,
          appearance.interfaceDensity,
          appearance.sidebarBehavior,
          appearance.zoomLevel,
        ])
      : false,
    privacyReviewed: Boolean(privacyRow || notificationRow) || privacyActivity,
  }
}
