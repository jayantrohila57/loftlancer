import { organizationJoinRequestsController } from "./org.join-requests.controller"
import { orgProvisioningController } from "./org.provisioning.controller"
import { orgSetupController } from "./org.setup.controller"

export const orgRouter = {
  joinRequests: organizationJoinRequestsController,
  setup: orgSetupController,
  provisioning: orgProvisioningController,
}
