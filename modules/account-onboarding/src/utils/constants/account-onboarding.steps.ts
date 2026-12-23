export const ACCOUNT_ONBOARDING_STEP_IDS = [
  "account.verify-email",
  "account.profile-identity",
  "account.sign-in-methods",
  "account.language-region",
  "account.appearance",
  "account.review-privacy",
] as const

export type AccountOnboardingStepId =
  (typeof ACCOUNT_ONBOARDING_STEP_IDS)[number]

export const ACCOUNT_ONBOARDING_STEP_ROUTES: Readonly<
  Record<AccountOnboardingStepId, string>
> = {
  "account.verify-email": "/account/profile",
  "account.profile-identity": "/account/profile",
  "account.sign-in-methods": "/account/security/connected-accounts",
  "account.language-region": "/account/language-region",
  "account.appearance": "/account/appearance",
  "account.review-privacy": "/account/privacy-data/consents",
}

export const ACCOUNT_ONBOARDING_NOTIFICATIONS_ROUTE =
  "/account/notifications" as const

export function isAccountOnboardingStepId(
  value: string
): value is AccountOnboardingStepId {
  return (ACCOUNT_ONBOARDING_STEP_IDS as readonly string[]).includes(value)
}

export function verifyEmailStepRequired(emailVerified: boolean): boolean {
  return !emailVerified
}

export function canSkipOnboardingStep(
  stepId: AccountOnboardingStepId,
  emailVerified: boolean
): boolean {
  if (stepId === "account.verify-email" && !emailVerified) return false
  return true
}
