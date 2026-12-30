import assert from "node:assert/strict"
import { readdir, readFile } from "node:fs/promises"
import { dirname, join, resolve } from "node:path"
import { test } from "node:test"
import { fileURLToPath } from "node:url"

const api = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const surfaces = resolve(api, "../../surfaces")
const verbs = /\b(?:GET|POST|PUT|PATCH|DELETE|OPTIONS|HEAD)\b/g

async function routeFiles(dir) {
  const result = []
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      for (const child of await routeFiles(join(dir, entry.name))) {
        result.push(join(entry.name, child))
      }
    } else if (entry.name === "route.ts") {
      result.push(entry.name)
    }
  }
  return result.sort()
}

function exportMethods(source) {
  const declarations = [
    ...source.matchAll(
      /export\s+(?:async\s+)?(?:function|const)\s+(GET|POST|PUT|PATCH|DELETE|OPTIONS|HEAD)\b/g
    ),
  ].map((match) => match[1])
  const named = [
    ...source.matchAll(/export\s+(?:const\s+)?\{([^}]*)\}/g),
  ].flatMap((match) => match[1].match(verbs) ?? [])
  return [...new Set([...declarations, ...named])].sort()
}

test("the dedicated service mounts every Auth HTTP route with identical methods", async () => {
  const legacy = join(surfaces, "auth/src/app/api")
  const mounted = join(api, "src/app/auth/api")
  assert.deepEqual(
    await routeFiles(mounted),
    [...(await routeFiles(legacy)), "app-read/route.ts"].sort()
  )
  for (const route of await routeFiles(legacy)) {
    const original = await readFile(join(legacy, route), "utf8")
    const wrapper = await readFile(join(mounted, route), "utf8")
    assert.deepEqual(exportMethods(wrapper), exportMethods(original), route)
    const target = wrapper.match(/from\s+"([^"]+)"/)?.[1]
    assert.ok(target, route)
    assert.equal(
      resolve(dirname(join(mounted, route)), `${target}.ts`),
      join(legacy, route)
    )
  }
})

test("the API service exposes Studio invitations and the intended Web compatibility routes", async () => {
  assert.deepEqual(await routeFiles(join(api, "src/app/studio/api")), [
    "actions/complete-join/route.ts",
    "actions/complete-plan-checkout/route.ts",
    "actions/continue-plan/route.ts",
    "actions/finish-accepted-invitation/route.ts",
    "actions/finish-after-invite/route.ts",
    "actions/go-plan/route.ts",
    "actions/list-join-requests/route.ts",
    "actions/list-members/route.ts",
    "actions/respond-join-request/route.ts",
    "actions/save-profile/route.ts",
    "actions/skip-invite/route.ts",
    "actions/sync-organization-create/route.ts",
    "actions/transfer-ownership/route.ts",
    "health/db/route.ts",
    "health/route.ts",
    "onboarding/invitations/route.ts",
    "sentry-test/route.ts",
  ])
  assert.deepEqual(await routeFiles(join(api, "src/app/api")), [
    "billing/checkout/route.ts",
    "billing/subscription-status/route.ts",
    "contact/route.ts",
    "health/db/route.ts",
    "health/route.ts",
    "sentry-test/route.ts",
  ])
})

test("dedicated Studio action transports expose POST only", async () => {
  const actions = join(api, "src/app/studio/api/actions")
  for (const route of await routeFiles(actions)) {
    assert.deepEqual(
      exportMethods(await readFile(join(actions, route), "utf8")),
      ["POST"],
      route
    )
  }
})
