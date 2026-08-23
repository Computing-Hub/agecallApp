import 'server-only'
import { env } from '@/lib/env'
import { manualProvider } from './manual'
import { stripeProvider } from './stripe'
import type { PaymentProvider } from './provider'

const PROVIDERS: Record<string, PaymentProvider> = {
  manual: manualProvider,
  stripe: stripeProvider,
}

export function getPaymentProvider(): PaymentProvider {
  return PROVIDERS[env.paymentProvider] ?? manualProvider
}

export type { CheckoutRequest, CheckoutResult, Money, PaymentProvider } from './provider'
