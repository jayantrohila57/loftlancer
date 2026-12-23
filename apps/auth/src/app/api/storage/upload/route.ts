import "@/shared/auth/auth.bootstrap"

import {
  preflightOrgStorageUpload,
  uploadOrgStorageFile,
} from "@modules/storage/server"

export const OPTIONS = preflightOrgStorageUpload
export const POST = uploadOrgStorageFile
