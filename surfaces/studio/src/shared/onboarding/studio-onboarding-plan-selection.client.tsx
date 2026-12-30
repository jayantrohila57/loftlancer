"use client"

import type { ReactNode } from "react"
import { createContext, useContext, useState } from "react"

type Plan = "starter" | "pro" | "studio"
type Selection = {
  selected: Plan | null
  setSelected: (value: Plan | null) => void
  pending: boolean
  setPending: (value: boolean) => void
}
const PlanSelectionContext = createContext<Selection | null>(null)

export function StudioOnboardingPlanSelectionProvider({
  children,
}: {
  readonly children: ReactNode
}) {
  const [selected, setSelected] = useState<Plan | null>(null)
  const [pending, setPending] = useState(false)
  return (
    <PlanSelectionContext.Provider
      value={{ selected, setSelected, pending, setPending }}
    >
      {children}
    </PlanSelectionContext.Provider>
  )
}

export function useStudioOnboardingPlanSelection() {
  const context = useContext(PlanSelectionContext)
  if (!context) throw new Error("Plan selection provider is missing")
  return context
}
