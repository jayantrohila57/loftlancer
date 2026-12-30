import { getAppHealthResponseBody } from "@modules/health"
import { serverEnv } from "@packages/t3-env/server"

export async function GET() {
  const { body, status } = await getAppHealthResponseBody("web", {
    checkDatabase: Boolean(serverEnv.DATABASE_URL),
  })
  return Response.json(body, { status })
}
