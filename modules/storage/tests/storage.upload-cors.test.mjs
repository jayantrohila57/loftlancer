import assert from "node:assert/strict"
import test from "node:test"
import {
  storageUploadPreflight,
  withStorageUploadCors,
} from "../src/server/shared/storage.upload-cors.ts"
import { storageUploadUrl } from "../src/utils/storage.upload-url.ts"

const auth = "https://auth.loftlancer.com/auth"
const studio = "https://studio.loftlancer.com"
const request = (origin, extra = {}, method = "OPTIONS") =>
  new Request(storageUploadUrl(auth), {
    method,
    headers: { ...(origin ? { origin } : {}), ...extra },
  })

test("multipart URL preserves configured Auth host and base path", () => {
  assert.equal(storageUploadUrl(auth), `${auth}/api/storage/upload`)
  assert.equal(storageUploadUrl(`${auth}/`), `${auth}/api/storage/upload`)
  assert.equal(
    storageUploadUrl("http://localhost:3002/auth"),
    "http://localhost:3002/auth/api/storage/upload"
  )
})

test("only exact Auth or Studio origin may preflight and credentials are enabled", () => {
  const headers = {
    "access-control-request-method": "POST",
    "access-control-request-headers": "Content-Type",
  }
  for (const origin of [studio, new URL(auth).origin]) {
    const response = storageUploadPreflight(request(origin, headers), studio)
    assert.equal(response.status, 204)
    assert.equal(response.headers.get("access-control-allow-origin"), origin)
    assert.equal(
      response.headers.get("access-control-allow-credentials"),
      "true"
    )
    assert.match(response.headers.get("vary"), /Origin/)
  }
  for (const origin of [
    "https://evil.loftlancer.com",
    "https://loftlancer.com",
    "https://studio.loftlancer.com.evil.test",
    "null",
    undefined,
  ]) {
    const response = storageUploadPreflight(request(origin, headers), studio)
    assert.equal(response.status, 403)
    assert.equal(response.headers.has("access-control-allow-origin"), false)
  }
  assert.equal(
    storageUploadPreflight(
      request(studio, {
        ...headers,
        "access-control-request-method": "DELETE",
      }),
      studio
    ).status,
    403
  )
  assert.equal(
    storageUploadPreflight(
      request(studio, {
        ...headers,
        "access-control-request-headers": "authorization",
      }),
      studio
    ).status,
    403
  )
  assert.equal(
    storageUploadPreflight(
      request("http://localhost:3003", headers),
      "http://localhost:3003"
    ).status,
    204
  )
  assert.equal(
    storageUploadPreflight(request("http://localhost:3003", headers), studio)
      .status,
    403
  )
})

test("POST blocks untrusted origins before handler and preserves authorized response status", async () => {
  let calls = 0
  const handle = async () => {
    calls++
    return Response.json({ error: "Sign in first." }, { status: 401 })
  }
  for (const origin of [undefined, "https://console.loftlancer.com", "null"]) {
    const response = await withStorageUploadCors(
      request(origin, {}, "POST"),
      handle,
      studio
    )
    assert.equal(response.status, 403)
    assert.equal(response.headers.has("access-control-allow-origin"), false)
  }
  assert.equal(calls, 0)
  for (const origin of [studio, new URL(auth).origin]) {
    const response = await withStorageUploadCors(
      request(origin, {}, "POST"),
      handle,
      studio
    )
    assert.equal(response.status, 401)
    assert.equal(response.headers.get("access-control-allow-origin"), origin)
    assert.equal(
      response.headers.get("access-control-allow-credentials"),
      "true"
    )
    assert.equal(response.headers.get("cache-control"), "no-store")
  }
  assert.equal(calls, 2)
})
