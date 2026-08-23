import 'server-only'

/**
 * Payment provider abstraction.
 *
 * The business operates from Jersey, Channel Islands, where provider availability is
 * genuinely variable — so the provider is configuration, not a hardcoded import of
 * one vendor's SDK. Nothing above this interface knows which provider is in use, and
 * no card data ever passes through the application.
 */

export type Money = { amountMinor: number; currency: 'GBP' }

export type CheckoutRequest = {
  bookingId: string
  description: string
  money: Money
  /** Where the provider should return the parent to when it is finished. */
  returnUrl: string
}

export type CheckoutResult =
  | { kind: 'redirect'; url: string; providerRef: string }
  | { kind: 'invoice'; reference: string; instructions: string }
  | { kind: 'free' }

export interface PaymentProvider {
  readonly id: string
  readonly label: string
  /** Whether this provider can take money from a payer in the given country. */
  supportsCountry(country: string): boolean
  createCheckout(request: CheckoutRequest): Promise<CheckoutResult>
}
