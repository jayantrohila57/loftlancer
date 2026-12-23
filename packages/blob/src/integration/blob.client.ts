import {
  del,
  getDownloadUrl,
  head,
  issueSignedToken,
  presignUrl,
  put,
} from "@vercel/blob"

export { BlobNotFoundError } from "@vercel/blob"

type BlobPutOptions = Omit<
  Parameters<typeof put>[2],
  "access" | "token" | "storeId" | "oidcToken"
>

function requireBlobToken(access: "public" | "private"): string {
  const storeId =
    access === "private"
      ? process.env.BLOB_PRIVATE_STORE_ID?.trim()
      : process.env.BLOB_STORE_ID?.trim()
  const token =
    access === "private"
      ? process.env.BLOB_PRIVATE_READ_WRITE_TOKEN?.trim()
      : process.env.BLOB_READ_WRITE_TOKEN?.trim()
  if (!storeId || !token) {
    throw new Error(`The ${access} Blob store is not configured`)
  }

  const normalizedStoreId = storeId.replace(/^store_/, "")
  // Match the store identifier in the SDK's read-write token. Never let
  // an explicit private operation fall back to the public/OIDC environment.
  const tokenPrefix = `vercel_blob_rw_${normalizedStoreId}_`
  if (
    !/^[a-zA-Z0-9-]+$/.test(normalizedStoreId) ||
    !token.startsWith(tokenPrefix) ||
    token.length === tokenPrefix.length
  ) {
    throw new Error(`The ${access} Blob credentials do not match its store`)
  }

  const otherStoreId =
    access === "private"
      ? process.env.BLOB_STORE_ID
      : process.env.BLOB_PRIVATE_STORE_ID
  const otherToken =
    access === "private"
      ? process.env.BLOB_READ_WRITE_TOKEN
      : process.env.BLOB_PRIVATE_READ_WRITE_TOKEN
  if (
    normalizedStoreId === otherStoreId?.trim().replace(/^store_/, "") ||
    token === otherToken?.trim()
  ) {
    throw new Error("The private and public Blob stores must be distinct")
  }
  return token
}

/** Public assets only (e.g. profile avatars). */
export function putPublicBlob(
  pathname: string,
  body: Parameters<typeof put>[1],
  options: BlobPutOptions
) {
  return put(pathname, body, {
    ...options,
    access: "public",
    token: requireBlobToken("public"),
  })
}

/** Private documents and privacy exports only; never falls back to public. */
export function putPrivateBlob(
  pathname: string,
  body: Parameters<typeof put>[1],
  options: BlobPutOptions
) {
  return put(pathname, body, {
    ...options,
    access: "private",
    token: requireBlobToken("private"),
  })
}

export function deletePrivateBlob(pathname: string) {
  return del(pathname, { token: requireBlobToken("private") })
}

export function headPrivateBlob(pathname: string) {
  return head(pathname, { token: requireBlobToken("private") })
}

/** Issue a path-scoped GET-only download valid no later than validUntil. */
export async function createPrivateBlobDownloadUrl(
  pathname: string,
  validUntil: number
): Promise<{ url: string; expiresAt: string }> {
  if (!pathname || pathname === "*") {
    throw new Error("A private Blob pathname is required")
  }
  const delegation = await issueSignedToken({
    pathname,
    operations: ["get"],
    validUntil,
    token: requireBlobToken("private"),
  })
  const effectiveExpiry = Math.min(validUntil, delegation.validUntil)
  const { presignedUrl } = await presignUrl(delegation, {
    operation: "get",
    pathname,
    validUntil: effectiveExpiry,
    access: "private",
  })
  return {
    url: getDownloadUrl(presignedUrl),
    expiresAt: new Date(effectiveExpiry).toISOString(),
  }
}
