import assert from "node:assert/strict"
import test from "node:test"
import { shouldUseSeparateAppApi } from "../src/shared/api/app-api-mode.ts"
import { toSurfaceSession } from "../src/shared/auth/surface-session.dto.ts"

test("unified UI routing defaults to the in-process monolith", () => {
  assert.equal(shouldUseSeparateAppApi({ unifiedRouting: "true" }), false)
  assert.equal(
    shouldUseSeparateAppApi({
      unifiedRouting: "true",
      apiOrigin: "http://127.0.0.1:3010",
    }),
    false
  )
  assert.equal(
    shouldUseSeparateAppApi({
      unifiedRouting: "true",
      apiMode: "separate",
    }),
    false
  )
  assert.equal(
    shouldUseSeparateAppApi({
      unifiedRouting: "false",
      apiMode: "separate",
      apiOrigin: "http://127.0.0.1:3010",
    }),
    false
  )
  assert.equal(
    shouldUseSeparateAppApi({
      unifiedRouting: "true",
      apiMode: "separate",
      apiOrigin: "http://127.0.0.1:3010",
    }),
    true
  )
})

test("verified surface identity exposes no session token or unnecessary identity metadata", () => {
  assert.deepEqual(
    toSurfaceSession({
      user: { id: "qa", email: "qa@example.test", name: "Test User" },
      session: {
        id: "private-id",
        token: "secret-token",
        activeOrganizationId: "org",
        ipAddress: "private-ip",
      },
    }),
    {
      user: { id: "qa", email: "qa@example.test" },
      session: { activeOrganizationId: "org" },
    }
  )
  assert.equal(toSurfaceSession(null), null)
  assert.equal(toSurfaceSession({ user: { id: "qa" }, session: {} }), null)
  assert.deepEqual(
    toSurfaceSession({
      user: { id: "qa", email: "qa@example.test" },
      session: {},
    }),
    {
      user: { id: "qa", email: "qa@example.test" },
      session: { activeOrganizationId: null },
    }
  )
})
