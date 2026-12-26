import assert from "node:assert/strict"
import { mkdtemp, readdir, readFile, rm } from "node:fs/promises"
import { registerHooks } from "node:module"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import { PGlite } from "@electric-sql/pglite"
import { PGLiteSocketServer } from "@electric-sql/pglite-socket"

const repo = fileURLToPath(new URL("../../../", import.meta.url))
// A test-only process must never load project .env files or inherit provider credentials.
const sandbox = await mkdtemp(join(tmpdir(), "loftlancer-org-integration-"))
process.chdir(sandbox)
for (const key of Object.keys(process.env)) {
  if (
    !["PATH", "HOME", "TMPDIR", "TEMP", "SystemRoot", "SYSTEMROOT"].includes(
      key
    )
  )
    delete process.env[key]
}
const migrationDir = join(repo, "packages/drizzle/migrations")
const db = await PGlite.create()
let socket
try {
  const migrations = (await readdir(migrationDir))
    .filter((n) => n.endsWith(".sql"))
    .sort()
  for (const file of migrations) {
    try {
      await db.exec(await readFile(join(migrationDir, file), "utf8"))
    } catch (error) {
      throw new Error(`Migration failed: ${file}`, { cause: error })
    }
  }
  console.log(
    "PASS: " +
      migrations.length +
      " real migrations replayed in an empty embedded PostgreSQL database."
  )
  await db.exec(`
    INSERT INTO "user"(id,name,email,email_verified) VALUES
      ('qa-owner','QA Owner','qa-owner@example.test',true),
      ('qa-admin','QA Admin','qa-admin@example.test',true),
      ('qa-target','QA Target','qa-target@example.test',true),
      ('qa-outsider','QA Outsider','qa-outsider@example.test',true);
    INSERT INTO organization(id,name,slug,created_at) VALUES
      ('qa-org-a','QA Organization A','qa-org-a',now()),('qa-org-b','QA Organization B','qa-org-b',now());
    INSERT INTO member(id,organization_id,user_id,role,created_at) VALUES
      ('qa-member-owner','qa-org-a','qa-owner','owner',now()),
      ('qa-member-admin','qa-org-a','qa-admin','admin',now()),
      ('qa-member-target','qa-org-a','qa-target','member',now()),
      ('qa-member-foreign','qa-org-b','qa-outsider','owner',now());
    INSERT INTO organization_profile(organization_id,type,tagline) VALUES ('qa-org-a','agency','Existing tagline');
  `)
  socket = new PGLiteSocketServer({
    db,
    host: "127.0.0.1",
    port: 0,
    maxConnections: 1,
    idleTimeout: 5000,
  })
  await socket.start()
  process.env.DATABASE_URL = `postgresql://postgres:postgres@${socket.getServerConn()}/postgres`
  process.env.SKIP_ENV_VALIDATION = "true"
  process.env.DB_POOL_MAX = "1"
  process.env.NODE_ENV = "test"
  registerHooks({
    resolve(specifier, context, next) {
      try {
        return next(specifier, context)
      } catch (error) {
        if (
          error.code === "ERR_MODULE_NOT_FOUND" &&
          specifier.startsWith(".") &&
          !specifier.endsWith(".ts")
        )
          return next(`${specifier}.ts`, context)
        throw error
      }
    },
  })
  const load = (p) => import(pathToFileURL(join(repo, p)).href)
  const { listOrganizationManagementMembers } = await load(
    "modules/org/src/server/services/org.service.members.ts"
  )
  const { readOrganizationSetupDraft, saveOrganizationSetupDraft } = await load(
    "modules/org/src/server/services/org.service.setup.ts"
  )
  const { transferOrganizationOwnership } = await load(
    "modules/org/src/server/services/org.service.ownership.ts"
  )
  const { listManagementHistory } = await load(
    "modules/org/src/server/services/org.service.management-history.ts"
  )
  const org = "qa-org-a"
  const directory = await listOrganizationManagementMembers({
    organizationId: org,
    actorUserId: "qa-owner",
    search: "target",
    page: 1,
    pageSize: 25,
  })
  assert.equal(directory.total, 1)
  assert.equal(directory.members[0].userId, "qa-target")
  await assert.rejects(() =>
    listOrganizationManagementMembers({
      organizationId: org,
      actorUserId: "qa-outsider",
      search: "",
      page: 1,
      pageSize: 25,
    })
  )
  console.log(
    "PASS: actual member directory searches and rejects cross-tenant readers."
  )
  const draft = await readOrganizationSetupDraft(org)
  assert.equal(draft.basics.tagline, "Existing tagline")
  await assert.rejects(() =>
    saveOrganizationSetupDraft({
      organizationId: org,
      actorUserId: "qa-target",
      patch: {},
    })
  )
  const profile = await saveOrganizationSetupDraft({
    organizationId: org,
    actorUserId: "qa-admin",
    patch: {
      basics: { type: "agency", tagline: "Updated" },
      contact: { primaryEmail: "qa-org@example.test" },
      location: {
        countryCode: "IN",
        timezone: "Asia/Kolkata",
        currencyCode: "INR",
      },
    },
  })
  assert.equal(profile.basics.tagline, "Updated")
  const reread = await readOrganizationSetupDraft(org)
  assert.equal(reread.contact.primaryEmail, "qa-org@example.test")
  console.log(
    "PASS: actual partial-profile completion, persistence and read/write permission checks."
  )
  await assert.rejects(() =>
    transferOrganizationOwnership({
      organizationId: org,
      actorUserId: "qa-admin",
      targetMemberId: "qa-member-target",
    })
  )
  await assert.rejects(() =>
    transferOrganizationOwnership({
      organizationId: org,
      actorUserId: "qa-owner",
      targetMemberId: "qa-member-foreign",
    })
  )
  await transferOrganizationOwnership({
    organizationId: org,
    actorUserId: "qa-owner",
    targetMemberId: "qa-member-target",
  })
  const members = await listOrganizationManagementMembers({
    organizationId: org,
    actorUserId: "qa-target",
    search: "",
    page: 1,
    pageSize: 25,
  })
  assert.equal(
    members.members.find((m) => m.userId === "qa-owner").role,
    "admin"
  )
  assert.equal(
    members.members.find((m) => m.userId === "qa-target").role,
    "owner"
  )
  const history = await listManagementHistory({
    organizationId: org,
    actorUserId: "qa-target",
    page: 1,
  })
  assert.equal(history.total, 2)
  assert.ok(
    history.events.some(
      (e) =>
        e.action === "organization.ownership.transferred" &&
        e.subjectName === "QA Target"
    )
  )
  await assert.rejects(() =>
    listManagementHistory({
      organizationId: org,
      actorUserId: "qa-outsider",
      page: 1,
    })
  )
  const otherHistory = await listManagementHistory({
    organizationId: "qa-org-b",
    actorUserId: "qa-outsider",
    page: 1,
  })
  assert.equal(otherHistory.total, 0)
  console.log(
    "PASS: actual ownership transfer, management history, and tenant-isolation checks."
  )
  const { respondToOrganizationJoinRequest, organizationJoinRequestService } =
    await load("modules/org/src/server/services/org.service.join-requests.ts")
  const { getDb } = await load("packages/drizzle/src/index.ts")
  const { invitation } = await load("packages/drizzle/src/schema/index.ts")
  await db.exec(`INSERT INTO organization_join_request(id,organization_id,user_id) VALUES
    ('qa-request-approve','qa-org-a','qa-outsider'),
    ('qa-request-fail','qa-org-b','qa-admin')`)
  const review = {
    organizationId: org,
    reviewerId: "qa-target",
    role: "owner",
    requestId: "qa-request-approve",
    decision: "approve",
    headers: new Headers(),
  }
  let repeated, withdrawn, sentEmail
  const approved = await respondToOrganizationJoinRequest(
    review,
    async (email) => {
      sentEmail = email
      withdrawn = await organizationJoinRequestService.withdraw(
        review.requestId,
        "qa-outsider"
      )
      repeated = await respondToOrganizationJoinRequest(review, async () => {
        throw new Error("Duplicate invitation callback")
      })
      // Invitation creation uses the SAME one-connection pool as review.
      await getDb()
        .insert(invitation)
        .values({
          id: "qa-request-invite",
          organizationId: org,
          email,
          role: "member",
          status: "pending",
          expiresAt: new Date(Date.now() + 3600000),
          createdAt: new Date(),
          inviterId: "qa-target",
        })
    }
  )
  assert.equal(sentEmail, "qa-outsider@example.test")
  assert.equal(withdrawn.error.code, "REQUEST_NOT_PENDING")
  assert.equal(repeated.error.code, "REQUEST_IN_PROGRESS")
  assert.equal(approved.data?.status, "invited")
  assert.equal(
    (
      await listManagementHistory({
        organizationId: org,
        actorUserId: "qa-target",
        page: 1,
      })
    ).events.filter((e) => e.action === "organization.join_request.approved")
      .length,
    1
  )
  console.log(
    "PASS: access approval releases the one-connection pool and prevents concurrent review or withdrawal."
  )
  const failedReview = {
    ...review,
    organizationId: "qa-org-b",
    reviewerId: "qa-outsider",
    requestId: "qa-request-fail",
  }
  const failed = await respondToOrganizationJoinRequest(
    failedReview,
    async () => {
      throw new Error("Simulated provider failure")
    }
  )
  assert.equal(failed.error.code, "INVITATION_SEND_FAILED")
  const pending = await db.query(
    "SELECT status, reviewed_at FROM organization_join_request WHERE id='qa-request-fail'"
  )
  assert.equal(pending.rows[0].status, "pending")
  assert.equal(pending.rows[0].reviewed_at, null)
  const declined = await respondToOrganizationJoinRequest(
    { ...failedReview, decision: "decline" },
    async () => {
      throw new Error("Decline must not send")
    }
  )
  assert.equal(declined.data?.status, "declined")
  console.log(
    "PASS: failed invitations release the claim and permit a later decision."
  )
  await db.exec("DROP TABLE organization_management_event")
  await assert.rejects(() =>
    transferOrganizationOwnership({
      organizationId: org,
      actorUserId: "qa-target",
      targetMemberId: "qa-member-owner",
    })
  )
  const rollback = await listOrganizationManagementMembers({
    organizationId: org,
    actorUserId: "qa-target",
    search: "",
    page: 1,
    pageSize: 25,
  })
  assert.equal(
    rollback.members.find((m) => m.userId === "qa-target").role,
    "owner"
  )
  assert.equal(
    rollback.members.find((m) => m.userId === "qa-owner").role,
    "admin"
  )
  console.log(
    "PASS: ownership transfer rolls back if durable management-history write fails."
  )
} finally {
  await globalThis.pgPool?.end()
  await socket?.stop()
  await db.close()
  process.chdir(repo)
  await rm(sandbox, { recursive: true, force: true })
}
