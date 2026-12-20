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
 * Finishes a first "Continue with Google" sign-in:
 * - if a registered customer already has this (Google-verified) email, the
 *   Google sign-in is linked to that customer, so they keep their orders;
 * - otherwise a new customer account is created from the Google profile.
 * A repeated call for an already linked sign-in just returns that customer.
 */
export const completeGoogleSignInWorkflow = createWorkflow(
  "complete-google-sign-in",
  (input: CompleteGoogleSignInInput) => {
    const info = resolveGoogleSignInStep({ authIdentityId: input.authIdentityId })

    when(
      "link-existing-customer",
      { info },
      ({ info }) => !info.alreadyLinkedCustomerId && !!info.existingCustomerId
    ).then(() => {
      const linkInput = transform({ input, info }, ({ input, info }) => ({
        authIdentityId: input.authIdentityId,
        actorType: "customer",
        value: info.existingCustomerId as string,
      }))
      setAuthAppMetadataStep(linkInput)
    })

    const created = when(
      "create-new-customer",
      { info },
      ({ info }) => !info.alreadyLinkedCustomerId && !info.existingCustomerId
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

    const result = transform({ info, created }, ({ info, created }) => ({
      customer_id: info.alreadyLinkedCustomerId ?? info.existingCustomerId ?? created?.id ?? null,
      linked: !info.alreadyLinkedCustomerId && !!info.existingCustomerId,
      created: !info.alreadyLinkedCustomerId && !info.existingCustomerId,
    }))

    return new WorkflowResponse(result)
  }
)
