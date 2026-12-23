export const accountOnboardingRoutes = {
  getProgress: {
    method: "POST" as const,
    path: "/openapi/security/account-onboarding/progress/get" as const,
    summary: "Get personal account onboarding progress",
    tags: ["Account onboarding"],
  },
  completeStep: {
    method: "POST" as const,
    path: "/openapi/security/account-onboarding/steps/complete" as const,
    summary: "Mark an account onboarding step complete",
    tags: ["Account onboarding"],
  },
  skipStep: {
    method: "POST" as const,
    path: "/openapi/security/account-onboarding/steps/skip" as const,
    summary: "Skip an optional account onboarding step",
    tags: ["Account onboarding"],
  },
  dismiss: {
    method: "POST" as const,
    path: "/openapi/security/account-onboarding/dismiss" as const,
    summary: "Dismiss account onboarding checklist",
    tags: ["Account onboarding"],
  },
  resume: {
    method: "POST" as const,
    path: "/openapi/security/account-onboarding/resume" as const,
    summary: "Show account onboarding checklist again",
    tags: ["Account onboarding"],
  },
}
