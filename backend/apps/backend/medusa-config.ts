import { loadEnv, defineConfig, Modules, ContainerRegistrationKeys } from '@medusajs/framework/utils'

loadEnv(process.env.NODE_ENV || 'development', process.cwd())

// "Continue with Google" switches on only once all three are set (Render env
// vars). Without them the Google provider would refuse to start.
const googleAuthEnabled = Boolean(
  process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET && process.env.GOOGLE_CALLBACK_URL
)

module.exports = defineConfig({
  admin: {
    // Default is 1MB — the admin dashboard's Media upload rejects anything
    // larger client-side before it ever reaches the server.
    maxUploadFileSize: 10 * 1024 * 1024, // 10MB
  },
  projectConfig: {
    databaseUrl: process.env.DATABASE_URL,
    // Wires the REDIS_URL already in .env.template into Medusa's session
    // store, event bus, cache and locking modules. Without this, Medusa
    // falls back to in-memory versions of all four — including sessions,
    // which is what triggers the "MemoryStore is not designed for a
    // production environment" warning (that store never evicts old
    // sessions, so it's also a slow memory leak on a long-running process).
    // A no-op until REDIS_URL is actually set to a real Redis instance.
    redisUrl: process.env.REDIS_URL,
    http: {
      storeCors: process.env.STORE_CORS!,
      adminCors: process.env.ADMIN_CORS!,
      authCors: process.env.AUTH_CORS!,
      jwtSecret: process.env.JWT_SECRET,
      cookieSecret: process.env.COOKIE_SECRET,
      // Admin users sign in with email and password only; customers can also use Google
      authMethodsPerActor: {
        user: ["emailpass"],
        customer: googleAuthEnabled ? ["emailpass", "google"] : ["emailpass"],
      },
    }
  },
  modules: [
    {
      resolve: "./src/modules/newsletter",
    },
    {
      // Declaring the auth module replaces Medusa's default one, so it keeps the
      // default email/password provider and MFA setting alongside Google.
      resolve: "@medusajs/medusa/auth",
      dependencies: [Modules.CACHE, ContainerRegistrationKeys.LOGGER],
      options: {
        mfa: {
          encryption_key: process.env.AUTH_MFA_ENCRYPTION_KEY,
        },
        providers: [
          {
            resolve: "@medusajs/medusa/auth-emailpass",
            id: "emailpass",
          },
          ...(googleAuthEnabled
            ? [
                {
                  resolve: "@medusajs/medusa/auth-google",
                  id: "google",
                  options: {
                    clientId: process.env.GOOGLE_CLIENT_ID,
                    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
                    callbackUrl: process.env.GOOGLE_CALLBACK_URL,
                  },
                },
              ]
            : []),
        ],
      },
    },
    {
      // Declaring the notification module replaces the default one, so it keeps
      // the admin's "feed" provider and adds Gmail for order emails (Gmail API,
      // or Gmail SMTP with an app password).
      resolve: "@medusajs/medusa/notification",
      options: {
        providers: [
          {
            resolve: "@medusajs/medusa/notification-local",
            id: "local",
            options: {
              name: "Local Notification Provider",
              channels: ["feed"],
            },
          },
          {
            resolve: "./src/modules/gmail-notification",
            id: "gmail",
            options: {
              channels: ["email"],
              user: process.env.GMAIL_USER,
              // Gmail API (preferred): same Google Cloud OAuth client as Google sign-in
              clientId: process.env.GOOGLE_CLIENT_ID,
              clientSecret: process.env.GOOGLE_CLIENT_SECRET,
              refreshToken: process.env.GMAIL_REFRESH_TOKEN,
              // Or Gmail SMTP with an app password
              appPassword: process.env.GMAIL_APP_PASSWORD,
              fromName: process.env.EMAIL_FROM_NAME || "Shahnisa",
              replyTo: process.env.EMAIL_REPLY_TO,
              // Defaults to Gmail (smtp.gmail.com:465); only set these to use another server
              host: process.env.SMTP_HOST || undefined,
              port: process.env.SMTP_PORT ? Number(process.env.SMTP_PORT) : undefined,
            },
          },
        ],
      },
    },
    {
      resolve: "@medusajs/medusa/payment",
      options: {
        providers: [
          {
            resolve: "./src/modules/razorpay",
            options: {
              keyId: process.env.RAZORPAY_KEY_ID,
              keySecret: process.env.RAZORPAY_KEY_SECRET,
            },
          },
        ],
      },
    },
    {
      resolve: "@medusajs/medusa/file",
      options: {
        providers: [
          {
            resolve: "@medusajs/file-s3",
            id: "r2",
            options: {
              // Cloudflare R2 speaks the S3 API — this is the same provider
              // used for AWS S3, pointed at R2's endpoint instead.
              file_url: process.env.R2_PUBLIC_URL,
              access_key_id: process.env.R2_ACCESS_KEY_ID,
              secret_access_key: process.env.R2_SECRET_ACCESS_KEY,
              region: "auto",
              bucket: process.env.R2_BUCKET,
              endpoint: process.env.R2_ENDPOINT,
              // R2 doesn't support S3 object ACLs — omit the ACL header
              // entirely rather than sending one R2 would reject.
              acl: false,
            },
          },
        ],
      },
    },
  ],
})
