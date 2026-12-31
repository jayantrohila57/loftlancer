"use client"
import { securityRpc } from "@modules/security/client"
import { useMutation, useQueryClient } from "@packages/react-query"
import { sessionKey } from "./sessions.hooks.keys"
export function useRevokeSession(userId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (sessionId: string) => {
      await securityRpc.security.sessions.revoke({ sessionId })
    },
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: sessionKey(userId) }),
  })
}
