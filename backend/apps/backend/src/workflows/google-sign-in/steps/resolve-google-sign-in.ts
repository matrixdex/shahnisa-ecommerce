import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { MedusaError, Modules } from "@medusajs/framework/utils"

export type ResolveGoogleSignInInput = { authIdentityId: string }

export type ResolveGoogleSignInOutput = {
  email: string
  firstName: string
  lastName: string
  /** Customer this Google sign-in is already linked to, if any */
  alreadyLinkedCustomerId: string | null
  /** A registered customer with the same email (an account made with Google earlier) */
  existingCustomerId: string | null
  /** An email-and-password account already exists for this email */
  hasPasswordAccount: boolean
}

/**
 * Reads the Google profile stored on the auth identity (Google only lets
 * verified emails through) and finds any account that already uses its email.
 */
export const resolveGoogleSignInStep = createStep(
  "resolve-google-sign-in",
  async ({ authIdentityId }: ResolveGoogleSignInInput, { container }) => {
    const authModule = container.resolve(Modules.AUTH)
    const customerModule = container.resolve(Modules.CUSTOMER)

    const identity = await authModule.retrieveAuthIdentity(authIdentityId, {
      relations: ["provider_identities"],
    })
    const google = identity.provider_identities?.find((p) => p.provider === "google")
    if (!google) {
      throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "This sign-in is not a Google sign-in.")
    }
    const meta = (google.user_metadata ?? {}) as Record<string, unknown>
    const email = typeof meta.email === "string" ? meta.email.trim() : ""
    if (!email) {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, "Google did not share an email address.")
    }
    const emails = Array.from(new Set([email, email.toLowerCase()]))

    const linked = identity.app_metadata?.customer_id
    const alreadyLinkedCustomerId = typeof linked === "string" && linked ? linked : null

    // An email-and-password sign-in for this email that belongs to a customer
    let hasPasswordAccount = false
    for (const entityId of emails) {
      const passwordIdentities = await authModule.listProviderIdentities(
        { provider: "emailpass", entity_id: entityId },
        { relations: ["auth_identity"] }
      )
      if (passwordIdentities.some((p) => !!p.auth_identity?.app_metadata?.customer_id)) {
        hasPasswordAccount = true
        break
      }
    }

    const [existing] = await customerModule.listCustomers(
      { email: emails, has_account: true },
      { take: 1 }
    )

    const fullName = typeof meta.name === "string" ? meta.name.trim() : ""
    const firstName =
      (typeof meta.given_name === "string" && meta.given_name) || fullName.split(/\s+/)[0] || ""
    const lastName =
      (typeof meta.family_name === "string" && meta.family_name) ||
      fullName.split(/\s+/).slice(1).join(" ") ||
      ""

    return new StepResponse<ResolveGoogleSignInOutput>({
      email,
      firstName,
      lastName,
      alreadyLinkedCustomerId,
      existingCustomerId: existing?.id ?? null,
      hasPasswordAccount,
    })
  }
)
