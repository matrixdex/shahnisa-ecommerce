import { authenticate, defineMiddlewares } from "@medusajs/framework/http"

export default defineMiddlewares({
  routes: [
    {
      // A first Google sign-in has a valid token but no customer yet
      matcher: "/store/google-customer",
      method: ["POST"],
      middlewares: [authenticate("customer", ["bearer"], { allowUnregistered: true })],
    },
  ],
})
