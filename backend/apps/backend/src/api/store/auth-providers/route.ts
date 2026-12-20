import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"

/**
 * GET /store/auth-providers
 * Tells the storefront which customer sign-in methods are switched on, so it
 * only shows "Continue with Google" once Google sign-in is configured.
 */
export const GET = async (req: MedusaRequest, res: MedusaResponse) => {
  const config = req.scope.resolve(ContainerRegistrationKeys.CONFIG_MODULE)
  const allowed = config.projectConfig.http.authMethodsPerActor?.customer ?? []
  res.json({ google: allowed.includes("google") })
}
