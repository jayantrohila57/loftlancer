"use client"

import { Skeleton } from "@packages/ui/components/skeleton"
import { useEffect, useRef } from "react"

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
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) load()
      },
      {
        root: element.closest('[data-slot="scroll-area-viewport"]'),
        rootMargin: "100px",
      }
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [active, loading, load])
  return (
    <div ref={ref} aria-live="polite">
      {loading ? (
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
      ) : null}
    </div>
  )
}
