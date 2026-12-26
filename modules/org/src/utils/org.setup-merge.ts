import type { z } from "zod"
import type {
  OrganizationSetupV2,
  organizationSetupPatchSchema,
} from "./validation/org.setup.schema"
import { organizationSetupSchemaV2 } from "./validation/org.setup.schema"

export type SetupPatch = z.infer<typeof organizationSetupPatchSchema>

export function mergeSetup(
  current: OrganizationSetupV2,
  patch: SetupPatch
): OrganizationSetupV2 {
  return organizationSetupSchemaV2.parse({
    version: 2,
    basics: { ...current.basics, ...patch.basics },
    business: { ...current.business, ...patch.business },
    contact: { ...current.contact, ...patch.contact },
    location: { ...current.location, ...patch.location },
    legal: { ...current.legal, ...patch.legal },
    branding: { ...current.branding, ...patch.branding },
    workspace: { ...current.workspace, ...patch.workspace },
    team: { ...current.team, ...patch.team },
  })
}
