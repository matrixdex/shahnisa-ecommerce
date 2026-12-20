import { ModuleProvider, Modules } from "@medusajs/framework/utils"
import GmailNotificationProviderService from "./service"

// Registers an "email" channel provider into Medusa's notification module
// (see medusa-config.ts). It sends through Gmail SMTP with an app password.
export default ModuleProvider(Modules.NOTIFICATION, {
  services: [GmailNotificationProviderService],
})
