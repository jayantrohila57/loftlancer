export const organizationJoinRequestRoutes = {
  withdraw: {
    method: "POST" as const,
    path: "/openapi/security/org/join-requests/withdraw" as const,
    summary: "Withdraw an access request",
    tags: ["Organization"],
  },
  search: {
    method: "POST" as const,
    path: "/openapi/security/org/join-requests/search" as const,
    summary: "Search organizations that can be joined",
    tags: ["Organization"],
  },
  create: {
    method: "POST" as const,
    path: "/openapi/security/org/join-requests/create" as const,
    summary: "Request access to an organization",
    tags: ["Organization"],
  },
  mine: {
    method: "POST" as const,
    path: "/openapi/security/org/join-requests/mine" as const,
    summary: "List the current user's organization access requests",
    tags: ["Organization"],
  },
  inbox: {
    method: "POST" as const,
    path: "/openapi/security/org/join-requests/inbox" as const,
    summary: "List requests to join the active organization",
    tags: ["Organization"],
  },
  respond: {
    method: "POST" as const,
    path: "/openapi/security/org/join-requests/respond" as const,
    summary: "Approve or decline an organization access request",
    tags: ["Organization"],
  },
} as const
