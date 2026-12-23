import assert from "node:assert/strict"
import { createRequire } from "node:module"
import { test } from "node:test"

import {
  createPrivateBlobDownloadUrl,
  deletePrivateBlob,
  headPrivateBlob,
  putPrivateBlob,
  putPublicBlob,
} from "../src/integration/blob.client.ts"

// Use the same locked undici instance as the Vercel Blob SDK so all its
// outbound requests are intercepted. No real token or network is used.
const require = createRequire(import.meta.url)
const sdkRequire = createRequire(require.resolve("@vercel/blob"))
const { MockAgent, getGlobalDispatcher, setGlobalDispatcher } =
  sdkRequire("undici")

test("separates public assets and every private document operation", async () => {
  const environment = {
    BLOB_STORE_ID: "store_publicMock001",
    BLOB_READ_WRITE_TOKEN: "vercel_blob_rw_publicMock001_fake",
    BLOB_PRIVATE_STORE_ID: "store_privateMock001",
    BLOB_PRIVATE_READ_WRITE_TOKEN: "vercel_blob_rw_privateMock001_fake",
    VERCEL_BLOB_API_URL: "https://blob-test.invalid/api/blob",
  }
  const previous = Object.fromEntries(
    Object.keys(environment).map((key) => [key, process.env[key]])
  )
  Object.assign(process.env, environment)

  const dispatcher = getGlobalDispatcher()
  const mock = new MockAgent()
  mock.disableNetConnect()
  setGlobalDispatcher(mock)
  try {
    const pool = mock.get("https://blob-test.invalid")
    const publicHeaders = {
      authorization: `Bearer ${environment.BLOB_READ_WRITE_TOKEN}`,
      "x-vercel-blob-store-id": "publicMock001",
      "x-vercel-blob-access": "public",
    }
    const privateHeaders = {
      authorization: `Bearer ${environment.BLOB_PRIVATE_READ_WRITE_TOKEN}`,
      "x-vercel-blob-store-id": "privateMock001",
    }

    // Explicit store-bound bearer tokens must be sent for every operation.
    pool
      .intercept({
        path: /\/api\/blob\/?\?pathname=/,
        method: "PUT",
        headers: publicHeaders,
      })
      .reply(200, {
        url: "https://publicmock001.public.blob.vercel-storage.com/avatar.png",
      })
    const avatar = await putPublicBlob("avatar.png", "avatar", {
      contentType: "image/png",
    })
    assert.match(avatar.url, /\.public\.blob\./)

    const filePath = "org/files/document.txt"
    pool
      .intercept({
        path: /\/api\/blob\/?\?pathname=/,
        method: "PUT",
        headers: { ...privateHeaders, "x-vercel-blob-access": "private" },
      })
      .reply(200, {
        url: "https://privatemock001.private.blob.vercel-storage.com/org/files/document.txt",
      })
    const file = await putPrivateBlob(filePath, "document", {
      contentType: "text/plain",
    })
    assert.match(file.url, /\.private\.blob\./)

    pool
      .intercept({
        path: /\/api\/blob\/?\?url=/,
        method: "GET",
        headers: privateHeaders,
      })
      .reply(200, { pathname: filePath })
    assert.equal((await headPrivateBlob(filePath)).pathname, filePath)

    const requestedExpiry = Date.now() + 24 * 60 * 60 * 1000
    const effectiveExpiry = requestedExpiry - 1000
    const delegationToken = `${Buffer.from(
      JSON.stringify({
        storeId: environment.BLOB_PRIVATE_STORE_ID,
        pathname: filePath,
        operations: ["get"],
        validUntil: effectiveExpiry,
      })
    ).toString("base64url")}.mock-signature`
    pool
      .intercept({
        path: "/api/blob/signed-token",
        method: "POST",
        headers: privateHeaders,
        body: JSON.stringify({
          pathname: filePath,
          operations: ["get"],
          validUntil: requestedExpiry,
        }),
      })
      .reply(200, {
        delegationToken,
        clientSigningToken: "fake-signing-key",
        validUntil: effectiveExpiry,
      })
    const signed = await createPrivateBlobDownloadUrl(filePath, requestedExpiry)
    const url = new URL(signed.url)
    assert.match(url.hostname, /\.private\.blob\.vercel-storage\.com$/)
    assert.equal(url.pathname, `/${filePath}`)
    assert.equal(url.searchParams.get("download"), "1")
    assert.equal(Date.parse(signed.expiresAt), effectiveExpiry)
    assert.ok(Date.parse(signed.expiresAt) <= requestedExpiry)

    pool
      .intercept({
        path: "/api/blob/delete",
        method: "POST",
        headers: privateHeaders,
        body: JSON.stringify({ urls: [filePath] }),
      })
      .reply(200, {})
    await deletePrivateBlob(filePath)

    mock.assertNoPendingInterceptors()

    // Missing, same-store, and mismatched credentials must fail before
    // calling the SDK. No fallback to the public env or OIDC is permitted.
    delete process.env.BLOB_PRIVATE_READ_WRITE_TOKEN
    assert.throws(
      () => putPrivateBlob(filePath, "data", {}),
      /private Blob store is not configured/
    )
    assert.throws(
      () => headPrivateBlob(filePath),
      /private Blob store is not configured/
    )
    assert.throws(
      () => deletePrivateBlob(filePath),
      /private Blob store is not configured/
    )
    await assert.rejects(
      createPrivateBlobDownloadUrl(filePath, requestedExpiry),
      /private Blob store is not configured/
    )

    process.env.BLOB_PRIVATE_READ_WRITE_TOKEN =
      environment.BLOB_READ_WRITE_TOKEN
    assert.throws(
      () => putPrivateBlob(filePath, "data", {}),
      /credentials do not match/
    )
    process.env.BLOB_PRIVATE_STORE_ID = environment.BLOB_STORE_ID
    assert.throws(
      () => putPrivateBlob(filePath, "data", {}),
      /stores must be distinct/
    )
    assert.throws(
      () => putPublicBlob("avatar.png", "avatar", {}),
      /stores must be distinct/
    )
    await assert.rejects(
      createPrivateBlobDownloadUrl("*", requestedExpiry),
      /pathname is required/
    )
  } finally {
    setGlobalDispatcher(dispatcher)
    await mock.close()
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key]
      else process.env[key] = value
    }
  }
})
