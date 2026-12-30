"use server"

import {
  studioActionScope,
  studioListMembersSchema,
  studioRespondJoinRequestSchema,
  studioSaveProfileSchema,
  studioTransferOwnershipSchema,
} from "@/shared/actions/studio-action-schema"
import * as Service from "./studio-org-management.action-service.server"

export async function transferStudioOwnership(
  input: Parameters<typeof Service.transferStudioOwnership>[0]
): Promise<Awaited<ReturnType<typeof Service.transferStudioOwnership>>> {
  return Service.transferStudioOwnership(
    studioTransferOwnershipSchema.parse(input)
  )
}

export async function saveStudioOrganizationProfile(
  input: Parameters<typeof Service.saveStudioOrganizationProfile>[0]
): Promise<Awaited<ReturnType<typeof Service.saveStudioOrganizationProfile>>> {
  return Service.saveStudioOrganizationProfile(
    studioSaveProfileSchema.parse(input)
  )
}

export async function listStudioManagementMembers(
  input: Parameters<typeof Service.listStudioManagementMembers>[0]
): Promise<Awaited<ReturnType<typeof Service.listStudioManagementMembers>>> {
  return Service.listStudioManagementMembers(
    studioListMembersSchema.parse(input)
  )
}

export async function listStudioJoinRequests(
  input: Parameters<typeof Service.listStudioJoinRequests>[0]
): Promise<Awaited<ReturnType<typeof Service.listStudioJoinRequests>>> {
  return Service.listStudioJoinRequests(studioActionScope.parse(input))
}

export async function respondStudioJoinRequest(
  input: Parameters<typeof Service.respondStudioJoinRequest>[0]
): Promise<Awaited<ReturnType<typeof Service.respondStudioJoinRequest>>> {
  return Service.respondStudioJoinRequest(
    studioRespondJoinRequestSchema.parse(input)
  )
}
