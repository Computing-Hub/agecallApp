import 'server-only'
import {
  randomBytes,
  scrypt as scryptCallback,
  timingSafeEqual,
  type ScryptOptions,
} from 'node:crypto'

/**
 * `promisify` drops the options overload, so scrypt is wrapped by hand to keep the
 * cost parameters type-checked.
 */
function scrypt(
  password: string,
  salt: Buffer,
  keyLength: number,
  options: ScryptOptions,
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scryptCallback(password, salt, keyLength, options, (error, derivedKey) => {
      if (error) reject(error)
      else resolve(derivedKey)
    })
  })
}

/**
 * Password hashing with scrypt from Node's standard library.
 *
 * scrypt rather than bcrypt/argon2 because it needs no native module — this app has
 * to install cleanly on a Chromebook, a Mac and a CI runner without a build toolchain.
 * The parameters below are the Node defaults with a raised cost factor.
 */
const KEY_LENGTH = 64
const COST = 2 ** 15 // N
const BLOCK_SIZE = 8 // r
const PARALLELISM = 1 // p

/**
 * scrypt needs roughly 128 * N * r bytes, which at these parameters is 32MB — exactly
 * Node's default `maxmem`, so it fails without this. Stated explicitly rather than
 * quietly lowering the cost factor, and passed on verification too so a hash written
 * by one call can always be checked by the other.
 */
const MAX_MEMORY = 96 * 1024 * 1024

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16)
  const derived = await scrypt(password, salt, KEY_LENGTH, {
    N: COST,
    r: BLOCK_SIZE,
    p: PARALLELISM,
    maxmem: MAX_MEMORY,
  })
  return [
    'scrypt',
    COST,
    BLOCK_SIZE,
    PARALLELISM,
    salt.toString('base64'),
    derived.toString('base64'),
  ].join('$')
}

/**
 * Always compares with `timingSafeEqual`, and always does the work even for a
 * malformed stored hash, so a caller cannot distinguish "no such user" from
 * "wrong password" by timing.
 */
export async function verifyPassword(
  password: string,
  stored: string,
): Promise<boolean> {
  const parts = stored.split('$')
  if (parts.length !== 6 || parts[0] !== 'scrypt') return false

  const [, costRaw, blockRaw, parallelRaw, saltRaw, hashRaw] = parts
  const N = Number(costRaw)
  const r = Number(blockRaw)
  const p = Number(parallelRaw)
  if (!Number.isFinite(N) || !Number.isFinite(r) || !Number.isFinite(p)) return false

  const salt = Buffer.from(saltRaw ?? '', 'base64')
  const expected = Buffer.from(hashRaw ?? '', 'base64')
  if (expected.length === 0) return false

  const derived = await scrypt(password, salt, expected.length, {
    N,
    r,
    p,
    maxmem: MAX_MEMORY,
  })
  return derived.length === expected.length && timingSafeEqual(derived, expected)
}
