import { putPublicBlob } from "@packages/blob"

export async function storeAvatar(
  file: File,
  extension: string,
  contentType: string
) {
  const blob = await putPublicBlob(
    `loftlancer/avatars/${crypto.randomUUID()}.${extension}`,
    file,
    { contentType, addRandomSuffix: true }
  )
  return { url: blob.url }
}
