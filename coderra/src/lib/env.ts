import 'server-only'

/**
 * The single place secrets are read. Nothing in here may be re-exported to a client
 * component, and nothing sensitive is ever prefixed NEXT_PUBLIC_.
 *
 * `authSecret` is a getter rather than a value so the check happens on first use
 * rather than at module load. A build should not need production secrets; a running
 * server absolutely should, and this still throws the moment one is needed.
 */

const isProduction = process.env.NODE_ENV === 'production'

/** Development-only fallback. Never used when NODE_ENV=production — see below. */
const DEV_AUTH_SECRET = 'coderra-development-only-secret-do-not-deploy'

export const env = {
  isProduction,

  get authSecret(): string {
    const secret = process.env.AUTH_SECRET
    if (secret && secret.length >= 16) return secret
    if (isProduction) {
      // Failing loudly is the correct behaviour. Signing sessions with a public
      // default would mean anyone could mint a valid admin cookie.
      throw new Error(
        'AUTH_SECRET is required in production and must be at least 16 characters.',
      )
    }
    return DEV_AUTH_SECRET
  },

  get databaseUrl(): string | null {
    return process.env.DATABASE_URL ?? null
  },

  get paymentProvider(): string {
    return (process.env.PAYMENT_PROVIDER ?? 'manual').toLowerCase()
  },

  get mailer(): string {
    return (process.env.MAILER ?? 'console').toLowerCase()
  },

  get codeCoach(): string {
    return (process.env.CODE_COACH ?? 'heuristic').toLowerCase()
  },

  get enquiryToEmail(): string {
    return process.env.ENQUIRY_TO_EMAIL ?? 'hello@coderra.je'
  },

  /**
   * An explicit, deliberately unwieldy opt-in that lets a production build run on the
   * in-memory prototype store — for demoing the built app, and nothing else.
   *
   * The guard it relaxes exists to prevent an *accident*. Nobody sets a variable with
   * this name by mistake, so an informed override is a better answer than making the
   * production build impossible to run at all.
   */
  get allowMemoryStoreInProduction(): boolean {
    return process.env.ALLOW_MEMORY_STORE_IN_PRODUCTION === 'true'
  },
}
