import 'server-only'
import type { CheckoutRequest, CheckoutResult, PaymentProvider } from './provider'

/**
 * Stripe adapter — deliberately unimplemented in Phase 1.
 *
 * It exists so the shape of a card provider is settled: `createCheckout` returns a
 * redirect URL rather than handling a card, so card details never touch this app.
 * Wiring it up means installing the SDK, reading STRIPE_SECRET_KEY from lib/env, and
 * adding a webhook route to confirm the payment — none of which changes any caller.
 */
export const stripeProvider: PaymentProvider = {
  id: 'stripe',
  label: 'Card payment',

  supportsCountry(country: string) {
    // Jersey is not in the EU/UK Stripe footprint for every account type, so the
    // set of supported payer countries is configuration rather than an assumption.
    return ['GB', 'JE', 'GG', 'IM', 'IE', 'FR'].includes(country.toUpperCase())
  },

  async createCheckout(_request: CheckoutRequest): Promise<CheckoutResult> {
    throw new Error(
      'The Stripe provider is not implemented in the MVP. Set PAYMENT_PROVIDER=manual.',
    )
  },
}
