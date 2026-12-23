import { BlobNotFoundError, headPrivateBlob } from "@packages/blob"

export async function orgStorageBlobExists(pathname: string) {
  try {
    await headPrivateBlob(pathname)
    return true
  } catch (error) {
    if (error instanceof BlobNotFoundError) {
      return false
    }
    throw error
  }
}
