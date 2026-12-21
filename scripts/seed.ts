// Usage: pnpm db:seed            reload all demo data (wipes every demo session)
//        tsx scripts/seed.ts --if-empty   seed only when the database is empty (Vercel build)
import 'dotenv/config'
import { db, pool } from '@/lib/db/client'
import { isSeeded, runSeed } from '@/lib/seed'
import { siteUrl } from '@/lib/site'

async function main() {
  if (process.argv.includes('--if-empty') && (await isSeeded(db))) {
    console.log('Seed skipped: database already has data.')
    return
  }
  const result = await runSeed(db, { siteUrl: siteUrl() })
  console.log(`Seeded Sinkor Bistro: ${result.menuItems} menu items, ${result.guests} guests.`)
}

main()
  .catch((error) => {
    console.error('Seed failed:', error instanceof Error ? error.message : error)
    process.exitCode = 1
  })
  .finally(() => pool.end())
