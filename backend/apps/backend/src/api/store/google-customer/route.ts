import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { completeGoogleSignInWorkflow } from "../../../workflows/google-sign-in"

/**
 * POST /store/google-customer
 * Called by the storefront right after its first "Continue with Google"
 * sign-in, with the token from /auth/customer/google/callback. Links the
 * sign-in to an existing account with the same email, or creates one. The
 * storefront then refreshes its token (/auth/token/refresh).
 */
export const POST = async (req: AuthenticatedMedusaRequest, res: MedusaResponse) => {
  const { actor_id, auth_identity_id } = req.auth_context
  if (actor_id) {
    res.json({ customer_id: actor_id, linked: false, created: false })
    return
  }
  const { result } = await completeGoogleSignInWorkflow(req.scope).run({
    input: { authIdentityId: auth_identity_id },
  })
  res.json(result)
}
