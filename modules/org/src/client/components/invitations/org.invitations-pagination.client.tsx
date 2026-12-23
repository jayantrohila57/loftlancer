"use client"

import { useInfiniteQuery } from "@packages/react-query"
import { Skeleton } from "@packages/ui/components/skeleton"
import { useEffect, useRef } from "react"

export type InvitationPageItem = {
  id: string
  organizationName: string | null
  role: string | null
  expiresAt: string
  createdAt: string
  organizationType: "freelancer" | "studio" | "agency" | "company" | null
  description: string | null
}

export type InvitationCounts = {
  all: number
  freelancer: number
  studio: number
  agency: number
  company: number
}

type Page = {
  items: InvitationPageItem[]
  nextCursor: string | null
  total: number
  counts: InvitationCounts
}

export function useInvitationPages(
  enabled: boolean,
  email: string | null,
  type: string
) {
  return useInfiniteQuery({
    queryKey: ["onboarding-invitations", "profile-v2", email, type],
    enabled: enabled && Boolean(email),
    initialPageParam: null as string | null,
    queryFn: async ({ pageParam }): Promise<Page> => {
      const base = process.env.NEXT_PUBLIC_BASE_PATH ?? ""
      const params = new URLSearchParams()
      if (pageParam) params.set("cursor", pageParam)
      if (type) params.set("type", type)
      const query = params.size ? `?${params}` : ""
      const response = await fetch(
        `${base}/api/onboarding/invitations${query}`,
        { cache: "no-store" }
      )
      if (!response.ok) throw new Error("Unable to load invitations")
      return response.json() as Promise<Page>
    },
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
  })
}

export function InvitationLoadMore({
  load,
  active,
  loading,
}: {
  load: () => void
  active: boolean
  loading: boolean
}) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const element = ref.current
    if (!element || !active || loading) return
    const root = element.closest('[data-slot="scroll-area-viewport"]')
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) load()
      },
      { root, rootMargin: "100px" }
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [active, loading, load])
  return (
    <div ref={ref} aria-live="polite">
      {loading ? <InvitationSkeletons /> : null}
    </div>
  )
}

export function InvitationSkeletons() {
  return (
    <div className="space-y-2" aria-hidden="true">
      {[0, 1].map((item) => (
        <div
          key={item}
          className="flex items-center gap-3 rounded-xl border p-3"
        >
          <Skeleton className="size-11 shrink-0 rounded-lg" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-3 w-20" />
          </div>
          <Skeleton className="h-9 w-20 rounded-md" />
        </div>
      ))}
    </div>
  )
}
