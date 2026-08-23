import 'server-only'
import { env } from '@/lib/env'
import { memoryRepository } from './memory'
import type { Repository } from './repository'

/**
 * Adapter selection, resolved on first use rather than at import time — a build
 * should not need a database, but a running server must not silently get the wrong
 * store.
 *
 * The in-memory store forgets everything on restart, so allowing it in production
 * would mean quietly losing a parent's bookings and a child's progress. Refusing to
 * serve is the safer failure.
 */
let resolved: Repository | null = null

function selectRepository(): Repository {
  if (resolved) return resolved

  if (env.databaseUrl) {
    // Phase 2: resolved = new PrismaRepository(). The interface is already the contract.
    throw new Error(
      'DATABASE_URL is set but the Prisma adapter is not implemented yet (Phase 2). ' +
        'Unset DATABASE_URL to run on the in-memory prototype store.',
    )
  }

  if (env.isProduction && !env.allowMemoryStoreInProduction) {
    throw new Error(
      'Refusing to serve: no DATABASE_URL. The in-memory store is a development ' +
        'prototype and must never hold real families\u2019 data. If you are demoing a ' +
        'production build and understand that everything will be lost on restart, set ' +
        'ALLOW_MEMORY_STORE_IN_PRODUCTION=true.',
    )
  }

  if (env.isProduction) {
    console.warn(
      '[coderra] Running a production build on the in-memory prototype store. ' +
        'All data will be lost when this process restarts. Never do this with real families.',
    )
  }

  resolved = memoryRepository
  return resolved
}

/**
 * A thin proxy so call sites can keep writing `repository.listStudents()` while the
 * adapter behind it is still chosen lazily.
 */
export const repository: Repository = new Proxy({} as Repository, {
  get(_target, property, receiver) {
    return Reflect.get(selectRepository(), property, receiver)
  },
})

export type { Repository }
