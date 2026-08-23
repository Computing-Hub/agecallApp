import 'server-only'
import { env } from '@/lib/env'
import { memoryRepository } from './memory'
import type { Repository } from './repository'

/**
 * Adapter selection, done once at module load.
 *
 * The in-memory store forgets everything on restart, so allowing it in production
 * would mean silently losing a caregiver's bookings and a child's progress. Refusing
 * to boot is the safer failure.
 */
function selectRepository(): Repository {
  if (env.databaseUrl) {
    // Phase 2: return new PrismaRepository(). The interface is already the contract.
    throw new Error(
      'DATABASE_URL is set but the Prisma adapter is not implemented yet (Phase 2). ' +
        'Unset DATABASE_URL to run on the in-memory prototype store.',
    )
  }

  if (env.isProduction) {
    throw new Error(
      'Refusing to start: no DATABASE_URL. The in-memory store is a development ' +
        'prototype and must never hold real families’ data.',
    )
  }

  return memoryRepository
}

export const repository: Repository = selectRepository()
export type { Repository }
