import { AsyncLocalStorage } from "node:async_hooks"
import { serverEnv } from "@packages/t3-env/server"
import type { Db } from "./drizzle.integration"
import { createDb } from "./drizzle.integration"

const globalForDb = globalThis as unknown as {
  drizzleDb: Db | undefined
}

const dbExecutorScope = new AsyncLocalStorage<Db>()

/** Keep all database access in a single transaction for a scoped operation. */
export function runWithDbExecutor<T>(executor: Db, run: () => T): T {
  return dbExecutorScope.run(executor, run)
}

export interface InitDbOptions {
  readonly databaseUrl: string
}

/** Creates the process-wide client (idempotent). */
export function initDb({ databaseUrl }: InitDbOptions): Db {
  if (!globalForDb.drizzleDb) {
    globalForDb.drizzleDb = createDb({ databaseUrl })
  }
  return globalForDb.drizzleDb
}

/** Returns the global client, lazily initializing from validated `serverEnv.DATABASE_URL`. */
export function getDb(): Db | undefined {
  const scoped = dbExecutorScope.getStore()
  if (scoped) return scoped
  if (globalForDb.drizzleDb) {
    return globalForDb.drizzleDb
  }

  const databaseUrl = serverEnv.DATABASE_URL
  if (!databaseUrl) {
    return undefined
  }

  return initDb({ databaseUrl })
}
