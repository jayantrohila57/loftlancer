export const STUDIO_ONBOARDING_STEPS = [
  {
    id: "organization",
    path: "/onboarding/organization",
    labelKey: "onboardingOrganizationStep",
    descriptionKey: "onboardingOrganizationStepDescription",
  },
  {
    id: "plan",
    path: "/onboarding/plan",
    labelKey: "onboardingPlanStep",
    descriptionKey: "onboardingPlanStepDescription",
  },
  {
    id: "invite",
    path: "/onboarding/invite",
    labelKey: "onboardingInviteStep",
    descriptionKey: "onboardingInviteStepDescription",
  },
] as const

export type StudioOnboardingStepId =
  (typeof STUDIO_ONBOARDING_STEPS)[number]["id"]

export const STUDIO_ONBOARDING_STEP_IDS: readonly StudioOnboardingStepId[] =
  STUDIO_ONBOARDING_STEPS.map((step) => step.id)

export function studioOnboardingStepIndex(stepId: StudioOnboardingStepId) {
  return STUDIO_ONBOARDING_STEPS.findIndex((step) => step.id === stepId)
}

export function studioOnboardingStepPath(stepId: StudioOnboardingStepId) {
  const step = STUDIO_ONBOARDING_STEPS.find((item) => item.id === stepId)
  return step?.path ?? STUDIO_ONBOARDING_STEPS[0].path
}

export function studioOnboardingFirstAccessibleStep(
  completed: ReadonlySet<StudioOnboardingStepId>,
  hasOrganization: boolean
): StudioOnboardingStepId {
  if (!hasOrganization || !completed.has("organization")) {
    return "organization"
  }
  if (!completed.has("plan")) {
    return "plan"
  }
  if (!completed.has("invite")) {
    return "invite"
  }
  return "invite"
}

export function studioOnboardingCanAccessStep(
  stepId: StudioOnboardingStepId,
  completed: ReadonlySet<StudioOnboardingStepId>,
  hasOrganization: boolean
) {
  const first = studioOnboardingFirstAccessibleStep(completed, hasOrganization)
  const stepIndex = studioOnboardingStepIndex(stepId)
  const firstIndex = studioOnboardingStepIndex(first)
  return stepIndex <= firstIndex
}

/** Decide whether the current memberships need create or join onboarding. */
export function resolveStudioOnboardingMembership(input: {
  readonly organizations: readonly {
    readonly id: string
    readonly slug: string
    readonly role: string
  }[]
  readonly createFinished: boolean
  readonly join: {
    readonly organizationId: string | null
    readonly finishedAt: Date | null
  } | null
}) {
  const joined = input.join?.finishedAt
    ? input.organizations.find((org) => org.id === input.join?.organizationId)
    : undefined
  if (joined) return { finished: true, joinPending: false, slug: joined.slug }
  if (input.createFinished && input.organizations.length > 0)
    return {
      finished: true,
      joinPending: false,
      slug: input.organizations[0]?.slug ?? null,
    }
  // Non-owner memberships must never enter the organization creator's billing flow.
  const hasOwnedOrganization = input.organizations.some((org) =>
    org.role.split(",").some((role) => role.trim().toLowerCase() === "owner")
  )
  return {
    finished: false,
    joinPending: input.organizations.length > 0 && !hasOwnedOrganization,
    slug: input.organizations[0]?.slug ?? null,
  }
}
