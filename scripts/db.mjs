// Database helper for the linked Supabase project:
//   npm run db:status | db:preview | db:backup | db:push
// Asks for the database password with hidden input and passes it to the Supabase CLI
// through SUPABASE_DB_PASSWORD, so it never appears on screen, in shell history or in a file.
// Using the password also avoids the CLI's temporary-login-role step, which can time out.
import { spawnSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { readHidden } from './lib/prompt.mjs'

const COMMANDS = {
  status: [['migration', 'list', '--remote']],
  preview: [['db', 'push', '--remote', '--dry-run']],
  backup: [
    ['db', 'dump', '--remote', '-f', 'backups/schema.sql'],
    ['db', 'dump', '--remote', '--data-only', '-f', 'backups/data.sql'],
  ],
  push: [['db', 'push', '--remote']],
}

const action = process.argv[2]
if (!COMMANDS[action]) {
  console.error(`Usage: node scripts/db.mjs <${Object.keys(COMMANDS).join('|')}>`)
  process.exit(1)
}

let password = process.env.SUPABASE_DB_PASSWORD
if (!password) {
  console.log('\nDatabase password: Supabase Dashboard > Project Settings > Database (use "Reset" if you do not know it).')
  try {
    password = await readHidden('  Database password: ')
  } catch (error) {
    console.error(`  ✗ ${error.message}`)
    process.exit(1)
  }
}
if (!password) {
  console.error('  ✗ No password entered.')
  process.exit(1)
}

if (action === 'push') console.log('\nTip: run "npm run db:backup" and "npm run db:preview" first.\n')
if (action === 'backup') mkdirSync('backups', { recursive: true })

for (const args of COMMANDS[action]) {
  const result = spawnSync('npx', ['supabase@latest', ...args], {
    stdio: 'inherit',
    shell: true, // needed for npx on Windows; the arguments contain no secrets
    env: { ...process.env, SUPABASE_DB_PASSWORD: password },
  })
  if (result.status !== 0) {
    console.error(`
  ✗ The Supabase command failed. Common causes:
    • "connection timeout": the project is paused or restarting. Open the Supabase Dashboard,
      click Restore if it shows Paused, wait 2–3 minutes and try again.
    • "password authentication failed": reset the database password in Project Settings > Database.
    • Check https://status.supabase.com for incidents.
`)
    process.exit(result.status ?? 1)
  }
}

if (action === 'backup') console.log('\n  ✓ Backup saved to backups/schema.sql and backups/data.sql (not tracked by Git). Keep it somewhere safe.\n')
