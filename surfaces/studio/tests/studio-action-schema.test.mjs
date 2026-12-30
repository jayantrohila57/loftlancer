import assert from "node:assert/strict"
import { registerHooks } from "node:module"
import test from "node:test"

// The package's public barrel also exports React/Next UI modules; the
// production export resolves to this schema file. Unit tests load its exact
// validation implementation without initializing any UI or data services.
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "@modules/org") {
      return nextResolve(
        new URL(
          "../../../modules/org/src/utils/validation/org.setup.schema.ts",
          import.meta.url
        ).href,
        context
      )
    }
    if (
      specifier === "zod" &&
      context.parentURL?.includes("/surfaces/studio/")
    ) {
      return nextResolve(specifier, {
        ...context,
        parentURL: new URL("../../auth/package.json", import.meta.url).href,
      })
    }
    return nextResolve(specifier, context)
  },
})

const {
  studioAcceptedInvitationSchema,
  studioActionLocale,
  studioActionScope,
  studioCompleteJoinSchema,
  studioContinuePlanSchema,
  studioListMembersSchema,
  studioRespondJoinRequestSchema,
  studioSaveProfileSchema,
  studioTransferOwnershipSchema,
} = await import("../src/shared/actions/studio-action-schema.ts")

const scope = { lang: "en-in", slug: "test-org", organizationId: "test-id" }
const cases = [
  [studioActionLocale, { lang: "en-us" }],
  [studioActionScope, scope],
  [studioContinuePlanSchema, { lang: "es-es", planTier: "free" }],
  [studioAcceptedInvitationSchema, { lang: "en-in", invitationId: "inv-id" }],
  [studioCompleteJoinSchema, { lang: "en-in", organizationId: "org-id" }],
  [studioTransferOwnershipSchema, { ...scope, targetMemberId: "member-id" }],
  [studioSaveProfileSchema, { ...scope, patch: {} }],
  [studioListMembersSchema, { ...scope, search: "", page: 1 }],
  [
    studioRespondJoinRequestSchema,
    { ...scope, requestId: "request-id", decision: "approve" },
  ],
]

test("each named action schema accepts its valid bounded input", () => {
  for (const [schema, input] of cases)
    assert.equal(schema.safeParse(input).success, true)
})

test("every action rejects caller-provided identity or unexpected fields", () => {
  for (const [schema, input] of cases) {
    for (const extra of [
      { userId: "spoof" },
      { role: "owner" },
      { actorUserId: "spoof" },
      { extra: true },
    ]) {
      assert.equal(schema.safeParse({ ...input, ...extra }).success, false)
    }
  }
})

test("all locale-bearing actions reject an invalid locale", () => {
  for (const [schema, input] of cases)
    assert.equal(
      schema.safeParse({ ...input, lang: "bad-locale" }).success,
      false
    )
})

test("operation-specific validation rejects invalid or oversized input", () => {
  for (const [schema, input] of [
    [studioActionScope, { ...scope, slug: "x".repeat(49) }],
    [studioActionScope, { ...scope, organizationId: "" }],
    [studioContinuePlanSchema, { lang: "en-us", planTier: "invalid" }],
    [
      studioAcceptedInvitationSchema,
      { lang: "en-us", invitationId: "x".repeat(257) },
    ],
    [studioCompleteJoinSchema, { lang: "en-us", organizationId: 123 }],
    [studioTransferOwnershipSchema, { ...scope, targetMemberId: "" }],
    [studioSaveProfileSchema, { ...scope, patch: null }],
    [studioListMembersSchema, { ...scope, search: "x".repeat(201), page: 1 }],
    [studioListMembersSchema, { ...scope, search: "", page: 0 }],
    [studioListMembersSchema, { ...scope, search: "", page: 10001 }],
    [
      studioRespondJoinRequestSchema,
      { ...scope, requestId: "", decision: "approve" },
    ],
    [
      studioRespondJoinRequestSchema,
      { ...scope, requestId: "request-id", decision: "owner" },
    ],
  ])
    assert.equal(schema.safeParse(input).success, false)
})
