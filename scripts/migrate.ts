// Applies pending SQL migrations from db/migrations. Used locally and in the Vercel build.
import 'dotenv/config'
import { drizzle } from 'drizzle-orm/node-postgres'
import { migrate } from 'drizzle-orm/node-postgres/migrator'
import { Pool } from 'pg'

async function main() {
  const connectionString = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL
  if (!connectionString) throw new Error('DATABASE_URL is not set.')
  const pool = new Pool({ connectionString, max: 1 })
  try {
    await migrate(drizzle(pool), { migrationsFolder: 'db/migrations' })
    console.log('Migrations applied.')
  } finally {
    await pool.end()
  }
}

main().catch((error) => {
  const cause =
    error instanceof Error && error.cause instanceof Error ? ` (${error.cause.message})` : ''
  console.error('Migration failed:', error instanceof Error ? error.message : error, cause)
  process.exitCode = 1
})
