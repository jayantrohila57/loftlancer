import { getDbHealthResponse } from "@modules/health"
import { connection, NextResponse } from "next/server"

export async function GET() {
  // Health reflects current runtime dependencies, never a build-time snapshot.
  await connection()
  const { body, status } = await getDbHealthResponse()

  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  })
}
