/** Presentation/navigation readiness, not an entitlement grant or provider mutation. */
export interface OrgProvisioningOverview {
  readonly organizationId: string
  readonly planTier: "free" | "paid"
  readonly subscriptionStatus: string
  readonly quotaBytes: number
  readonly entitlementsDegraded: boolean
  readonly provisioningStep: string
  readonly autumnBound: boolean
}

export function isOrgProvisioningReady(
  overview: OrgProvisioningOverview
): boolean {
  if (overview.planTier === "free") {
    // `autumn_bound` is the historical post-local-bootstrap marker: the
    // entitlement row and default storage root already committed together.
    // Free Starter uses those internal entitlements, not provider binding.
    return (
      overview.subscriptionStatus === "active" &&
      overview.quotaBytes > 0 &&
      !overview.entitlementsDegraded &&
      (overview.provisioningStep === "autumn_bound" ||
        overview.provisioningStep === "complete")
    )
  }
  // Preserve the existing paid provisioning contract.
  return overview.provisioningStep === "complete" && overview.autumnBound
}
