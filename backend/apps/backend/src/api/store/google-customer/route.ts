import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { completeGoogleSignInWorkflow } from "../../../workflows/google-sign-in"

/**
 * POST /store/google-customer
 * Called by the storefront after every "Continue with Google" sign-in, with
 * the token from /auth/customer/google/callback. Creates the customer on a
 * first sign-in. Answers 409 when an email-and-password account already uses
 * the email: the storefront then drops the Google token and asks the shopper
 * to sign in with their email and password.
 */
export const POST = async (req: AuthenticatedMedusaRequest, res: MedusaResponse) => {
  const { result } = await completeGoogleSignInWorkflow(req.scope).run({
    input: { authIdentityId: req.auth_context.auth_identity_id },
  })
  if (result.blocked) {
    res.status(409).json({
      type: "account_exists",
      message: "Account exists. Login with email/password.",
    })
    return
  }
  res.json(result)
}
