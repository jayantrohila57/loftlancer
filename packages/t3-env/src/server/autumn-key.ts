/**
 * Loftlancer is pre-launch: billing remains in the existing Autumn sandbox.
 * This guard must be deliberately revised when live payments are enabled.
 */
export function validateSandboxAutumnSecretKey(
  value: string | undefined
): string | undefined {
  if (!value) return undefined
  if (!/^am_sk_test_\S+$/.test(value)) {
    throw new Error("Billing is sandbox-only; an Autumn test key is required")
  }
  return value
}
