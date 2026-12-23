import { createPrivateBlobDownloadUrl } from "@packages/blob"

import { ORG_STORAGE_SIGNED_URL_TTL_MS } from "../../utils/constants/storage.constants.limits"
import { assertOrgScopedBlobPathname } from "../../utils/storage.blob-path"

export async function createOrgStorageDownloadUrl(input: {
  organizationId: string
  pathname: string
}) {
  assertOrgScopedBlobPathname({
    organizationId: input.organizationId,
    pathname: input.pathname,
  })
  const validUntil = Date.now() + ORG_STORAGE_SIGNED_URL_TTL_MS
  return createPrivateBlobDownloadUrl(input.pathname, validUntil)
}
