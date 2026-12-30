import { getAppHealthResponseBody } from "@modules/health"
import { connection, NextResponse } from "next/server"

import { serverEnv } from "@/shared/config/auth.server-env"

export async function GET() {
  // Health reflects current runtime dependencies, never a build-time snapshot.
  await connection()
  const { body, status } = await getAppHealthResponseBody("auth", {
    checkDatabase: Boolean(serverEnv.DATABASE_URL),
  })
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  })
}
