import {
  createWorkflow,
  transform,
  when,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import {
  createCustomerAccountWorkflow,
  setAuthAppMetadataStep,
} from "@medusajs/medusa/core-flows"
import { resolveGoogleSignInStep } from "./steps/resolve-google-sign-in"

export type CompleteGoogleSignInInput = { authIdentityId: string }

/**
 * Finishes a "Continue with Google" sign-in. One email, one account:
 * - if an email-and-password account already uses this email, Google sign-in
 *   is refused (and any earlier link to that account is removed), so the
 *   shopper signs in with their email and password;
 * - a Google sign-in that already has its own account just continues;
 * - otherwise an account is created from the Google profile (or, if a Google
 *   account for this email exists without a link, it is linked back).
 */
export const completeGoogleSignInWorkflow = createWorkflow(
  "complete-google-sign-in",
  (input: CompleteGoogleSignInInput) => {
    const info = resolveGoogleSignInStep({ authIdentityId: input.authIdentityId })

    // Password account exists: undo an earlier link so Google no longer signs in to it
    when(
      "unlink-from-password-account",
      { info },
      ({ info }) => info.hasPasswordAccount && !!info.alreadyLinkedCustomerId
    ).then(() => {
      const unlinkInput = transform({ input }, ({ input }) => ({
        authIdentityId: input.authIdentityId,
        actorType: "customer",
        value: null,
      }))
      setAuthAppMetadataStep(unlinkInput).config({ name: "unlink-google-sign-in" })
    })

    when(
      "link-existing-google-account",
      { info },
      ({ info }) => !info.hasPasswordAccount && !info.alreadyLinkedCustomerId && !!info.existingCustomerId
    ).then(() => {
      const linkInput = transform({ input, info }, ({ input, info }) => ({
        authIdentityId: input.authIdentityId,
        actorType: "customer",
        value: info.existingCustomerId as string,
      }))
      setAuthAppMetadataStep(linkInput).config({ name: "link-google-sign-in" })
    })

    const created = when(
      "create-new-customer",
      { info },
      ({ info }) => !info.hasPasswordAccount && !info.alreadyLinkedCustomerId && !info.existingCustomerId
    ).then(() => {
      const accountInput = transform({ input, info }, ({ input, info }) => ({
        authIdentityId: input.authIdentityId,
        customerData: {
          email: info.email,
          first_name: info.firstName,
          last_name: info.lastName,
        },
      }))
      return createCustomerAccountWorkflow.runAsStep({ input: accountInput })
    })

    const result = transform({ info, created }, ({ info, created }) => {
      if (info.hasPasswordAccount) {
        return { blocked: true, customer_id: null, created: false }
      }
      return {
        blocked: false,
        customer_id: info.alreadyLinkedCustomerId ?? info.existingCustomerId ?? created?.id ?? null,
        created: !info.alreadyLinkedCustomerId && !info.existingCustomerId,
      }
    })

    return new WorkflowResponse(result)
  }
)
