import { attachDatabasePool } from '@vercel/functions'
import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'
import * as schema from './schema'

function createPool() {
  const connectionString = process.env.DATABASE_URL
  if (!connectionString) throw new Error('DATABASE_URL is not set. Copy .env.example to .env.')
  const pool = new Pool({ connectionString, max: 5, idleTimeoutMillis: 10_000 })
  // On Vercel Fluid compute, lets idle connections close before a function is suspended.
  attachDatabasePool(pool)
  return pool
}

// Reuse one pool across hot reloads in development.
const globalForDb = globalThis as unknown as { corexPool?: Pool }
export const pool = globalForDb.corexPool ?? createPool()
if (process.env.NODE_ENV !== 'production') globalForDb.corexPool = pool

export const db = drizzle(pool, { schema })
export type Db = typeof db
export type Tx = Parameters<Parameters<Db['transaction']>[0]>[0]
