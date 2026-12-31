import { AsyncLocalStorage } from "node:async_hooks"

type OrgAuthRequestContext = {
  readonly userId: string
}

const orgAuthRequestStore = new AsyncLocalStorage<OrgAuthRequestContext>()

export function runWithOrgAuthActor<T>(
  userId: string | null | undefined,
  run: () => T | Promise<T>
): T | Promise<T> {
  if (!userId) return run()
  return orgAuthRequestStore.run({ userId }, run)
}

export function readOrgAuthActorUserId(): string | null {
  return orgAuthRequestStore.getStore()?.userId ?? null
}

type OrgCreateAfterCommit = () => Promise<void>
const orgCreateCommitScope = new AsyncLocalStorage<OrgCreateAfterCommit[]>()

/** Only the transaction-bound organization create route may create owners. */
export function runWithOrgCreateCommitQueue<T>(
  queue: OrgCreateAfterCommit[],
  run: () => T
): T {
  return orgCreateCommitScope.run(queue, run)
}

export function isOrgCreateTransactionActive(): boolean {
  return orgCreateCommitScope.getStore() !== undefined
}

/** Provider calls and success events must happen only after durable commit. */
export function deferOrgCreateAfterCommit(run: OrgCreateAfterCommit): void {
  const queue = orgCreateCommitScope.getStore()
  if (!queue) throw new Error("Organization create transaction required")
  queue.push(run)
}
