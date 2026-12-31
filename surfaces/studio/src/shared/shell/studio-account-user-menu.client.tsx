"use client"

import { AccountUserMenuLoader } from "@modules/shell"
import { useRouter } from "@/shared/i18n/studio.i18n"

export function StudioAccountUserMenu() {
  const router = useRouter()
  return (
    <AccountUserMenuLoader
      onOpenAccount={() => router.push("/settings/_account/profile")}
    />
  )
}
