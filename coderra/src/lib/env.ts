import 'server-only'

/**
 * The single place secrets are read. Nothing in here may be re-exported to a client
 * component, and nothing sensitive is ever prefixed NEXT_PUBLIC_.
 */

const isProduction = process.env.NODE_ENV === 'production'

/** Development-only fallback. Never used when NODE_ENV=production — see below. */
const DEV_AUTH_SECRET = 'coderra-development-only-secret-do-not-deploy'

function readAuthSecret(): string {
  const secret = process.env.AUTH_SECRET
  if (secret && secret.length >= 16) return secret
  if (isProduction) {
    // Failing to boot is the correct behaviour. Signing sessions with a public
    // default would mean anyone could mint a valid admin cookie.
    throw new Error(
      'AUTH_SECRET is required in production and must be at least 16 characters.',
    )
  }
  return DEV_AUTH_SECRET
}

export const env = {
  isProduction,
  authSecret: readAuthSecret(),
  databaseUrl: process.env.DATABASE_URL ?? null,
  paymentProvider: (process.env.PAYMENT_PROVIDER ?? 'manual').toLowerCase(),
  mailer: (process.env.MAILER ?? 'console').toLowerCase(),
  codeCoach: (process.env.CODE_COACH ?? 'heuristic').toLowerCase(),
  enquiryToEmail: process.env.ENQUIRY_TO_EMAIL ?? 'hello@coderra.je',
} as const
