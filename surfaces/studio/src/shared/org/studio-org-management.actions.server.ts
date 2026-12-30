"use server"

import { requestStudioAction } from "@/shared/actions/studio-action-client.server"
import type * as Legacy from "./studio-org-management.action-service.server"

export async function transferStudioOwnership(
  input: Parameters<typeof Legacy.transferStudioOwnership>[0]
): Promise<Awaited<ReturnType<typeof Legacy.transferStudioOwnership>>> {
  if (process.env.NEXT_PUBLIC_UNIFIED_FRONTEND === "true")
    return requestStudioAction("transfer-ownership", input)
  return (
    await import("./studio-org-management.action-service.server")
  ).transferStudioOwnership(input)
}

export async function saveStudioOrganizationProfile(
  input: Parameters<typeof Legacy.saveStudioOrganizationProfile>[0]
): Promise<Awaited<ReturnType<typeof Legacy.saveStudioOrganizationProfile>>> {
  if (process.env.NEXT_PUBLIC_UNIFIED_FRONTEND === "true")
    return requestStudioAction("save-profile", input)
  return (
    await import("./studio-org-management.action-service.server")
  ).saveStudioOrganizationProfile(input)
}

export async function listStudioManagementMembers(
  input: Parameters<typeof Legacy.listStudioManagementMembers>[0]
): Promise<Awaited<ReturnType<typeof Legacy.listStudioManagementMembers>>> {
  if (process.env.NEXT_PUBLIC_UNIFIED_FRONTEND === "true")
    return requestStudioAction("list-members", input)
  return (
    await import("./studio-org-management.action-service.server")
  ).listStudioManagementMembers(input)
}

export async function listStudioJoinRequests(
  input: Parameters<typeof Legacy.listStudioJoinRequests>[0]
): Promise<Awaited<ReturnType<typeof Legacy.listStudioJoinRequests>>> {
  if (process.env.NEXT_PUBLIC_UNIFIED_FRONTEND === "true")
    return requestStudioAction("list-join-requests", input)
  return (
    await import("./studio-org-management.action-service.server")
  ).listStudioJoinRequests(input)
}

export async function respondStudioJoinRequest(
  input: Parameters<typeof Legacy.respondStudioJoinRequest>[0]
): Promise<Awaited<ReturnType<typeof Legacy.respondStudioJoinRequest>>> {
  if (process.env.NEXT_PUBLIC_UNIFIED_FRONTEND === "true")
    return requestStudioAction("respond-join-request", input)
  return (
    await import("./studio-org-management.action-service.server")
  ).respondStudioJoinRequest(input)
}
