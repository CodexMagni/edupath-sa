// Preflight check for local development: `npm run doctor` (also runs before `npm run dev`).
// Never prints secret values — only whether things are present and safe.
import { existsSync, readFileSync } from 'node:fs'

const problems = []
const warnings = []
const ok = []

// 1. Node version
const [major, minor] = process.versions.node.split('.').map(Number)
if (major < 22 || (major === 22 && minor < 13)) problems.push(`Node ${process.versions.node} found; use Node 22.13+ (see .nvmrc).`)
else ok.push(`Node ${process.versions.node}`)

// 2. Dependencies
if (!existsSync('node_modules')) problems.push('Dependencies missing. Run: npm ci')
else ok.push('Dependencies installed')

// 3. .env
if (!existsSync('.env')) {
  problems.push('No .env file. Run: Copy-Item .env.example .env  (then add your Supabase URL and anon key)')
} else {
  const env = Object.fromEntries(
    readFileSync('.env', 'utf8')
      .split(/\r?\n/)
      .filter(line => line.trim() && !line.trim().startsWith('#') && line.includes('='))
      .map(line => {
        const i = line.indexOf('=')
        return [line.slice(0, i).trim(), line.slice(i + 1).trim().replace(/^["']|["']$/g, '')]
      }),
  )

  const url = env.VITE_SUPABASE_URL
  if (!url) problems.push('VITE_SUPABASE_URL is empty in .env')
  else if (!/^https:\/\/[a-z0-9-]+\.supabase\.(co|in)\/?$/.test(url) && !url.startsWith('http://localhost') && !url.startsWith('http://127.0.0.1')) {
    warnings.push('VITE_SUPABASE_URL does not look like https://<project-ref>.supabase.co')
  } else ok.push('VITE_SUPABASE_URL set')

  const anon = env.VITE_SUPABASE_ANON_KEY
  if (!anon) problems.push('VITE_SUPABASE_ANON_KEY is empty in .env')
  else if (anon.startsWith('sb_secret_') || /service_role/.test(Buffer.from(anon.split('.')[1] ?? '', 'base64').toString())) {
    problems.push('VITE_SUPABASE_ANON_KEY is a SERVICE-ROLE/SECRET key. Replace it with the publishable/anon key and rotate the secret key.')
  } else ok.push('VITE_SUPABASE_ANON_KEY set (publishable)')

  // Server secrets must never be in the frontend env
  const leaked = Object.keys(env).filter(key =>
    /ANTHROPIC|CLAUDE|GEMINI|DEEPSEEK|OPENAI|RESEND|SERVICE_ROLE|SECRET/i.test(key) && env[key])
  if (leaked.length) {
    problems.push(`Server secrets found in .env (${leaked.join(', ')}). Move them to Supabase secrets: npx supabase@latest secrets set NAME=value — then delete them from .env.`)
  }
}

for (const line of ok) console.log(`  ✓ ${line}`)
for (const line of warnings) console.log(`  ! ${line}`)
for (const line of problems) console.log(`  ✗ ${line}`)

if (problems.length) {
  console.log('\nFix the items marked ✗, then run the command again.\n')
  process.exit(1)
}
console.log('\nPreflight OK. AI (Gemini) runs server-side: if AI features fail, check the GEMINI_API_KEY and GEMINI_MODEL_* Supabase secrets and run npm run fn:deploy.\n')
