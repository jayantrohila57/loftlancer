import assert from "node:assert/strict"

// This script is intentionally pinned to loopback and assumes a local API service
// initialized with a disposable database URL. Never use production credentials for it.
const origin = "http://127.0.0.1:3010"
const checks = [
  ["/auth/api/sign-in/social-providers", 200],
  ["/studio/api/onboarding/invitations", 401],
  ["/auth/api/reference", 401],
  ["/api/billing/subscription-status", 401],
  ["/auth/api/auth/get-session", 200],
  [
    "/auth/api/rpc/test",
    403,
    { method: "OPTIONS", headers: { Origin: "https://untrusted.invalid" } },
  ],
]
for (const [route, expected, init] of checks) {
  const response = await fetch(origin + route, {
    ...init,
    redirect: "manual",
    signal: AbortSignal.timeout(45_000),
  })
  assert.equal(response.status, expected, route)
  await response.body?.cancel()
  console.log("PASS", route, response.status)
}
