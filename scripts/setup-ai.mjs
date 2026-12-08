// Guided Gemini setup: `npm run ai:setup`
//   1. asks for the key (hidden input; never printed, logged or saved in the project)
//   2. checks it with Google and explains problems in plain language
//   3. suggests stable models your key can use, then runs a tiny test request
//   4. uploads the secrets to Supabase and deploys the `ai` function
import { spawnSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createInterface } from 'node:readline/promises'
import { explainKeyError, suggestModels } from './lib/gemini-models.mjs'
import { readHidden } from './lib/prompt.mjs'

const API = 'https://generativelanguage.googleapis.com/v1beta'
const say = (text = '') => console.log(text)
const ok = text => say(`  ✓ ${text}`)
const fail = text => say(`  ✗ ${text}`)

async function ask(question, fallback = '') {
  const rl = createInterface({ input: process.stdin, output: process.stdout })
  const answer = (await rl.question(question)).trim()
  rl.close()
  return answer || fallback
}

const yes = async question => /^(y|yes|)$/i.test(await ask(`${question} (Y/n) `))

async function google(path, key, init = {}) {
  const response = await fetch(`${API}${path}`, {
    ...init,
    headers: { 'x-goog-api-key': key, 'Content-Type': 'application/json', ...init.headers },
    signal: AbortSignal.timeout(30_000),
  })
  const body = await response.json().catch(() => ({}))
  return { status: response.status, ok: response.ok, body }
}

function supabase(args) {
  // shell: true so `npx` resolves on Windows; arguments contain no secrets.
  return spawnSync('npx', ['supabase@latest', ...args], { stdio: 'inherit', shell: true }).status === 0
}

async function chooseModel(label, suggested, stable) {
  say(`\n  ${label} model (suggested: ${suggested})`)
  stable.forEach((id, index) => say(`    ${index + 1}. ${id}${id === suggested ? '  ← suggested' : ''}`))
  const answer = await ask('  Press Enter to accept, or type a number: ')
  const index = Number(answer) - 1
  return Number.isInteger(index) && stable[index] ? stable[index] : suggested
}

async function main() {
  say('\nEduPath SA · Gemini AI setup\n')

  const projectRef = existsSync('supabase/.temp/project-ref') ? readFileSync('supabase/.temp/project-ref', 'utf8').trim() : null
  if (projectRef) ok(`Supabase project linked (${projectRef})`)
  else {
    fail('This folder is not linked to a Supabase project yet.')
    const ref = await ask('  Enter your Supabase project ref (Dashboard > Project Settings), or press Enter to stop: ')
    if (!ref) return say('\nRun `npx supabase@latest link` and try again.\n')
    if (!supabase(['link', '--project-ref', ref])) return fail('Linking failed. Check the project ref and that you are logged in (npx supabase@latest login).')
  }

  say('\nPaste your Gemini API key. It will show as *** and is never saved in this project.')
  say('Get one from Google AI Studio at https://aistudio.google.com/api-keys (it should start with "AIza"). Free-tier model access and quotas vary.\n')
  const key = await readHidden('  Gemini API key: ')
  if (!key) return fail('No key entered.')
  if (key.startsWith('AQ.')) return fail(explainKeyError(401, '', key))

  say('\nChecking the key with Google…')
  const list = await google('/models?pageSize=1000', key)
  if (!list.ok) return fail(explainKeyError(list.status, list.body, key))
  ok('Google accepted the key')

  const { research: suggestedResearch, fast: suggestedFast, stable } = suggestModels(list.body.models)
  if (!suggestedResearch) return fail('No stable Gemini text model is available to this key. Check the key\'s project in Google AI Studio.')
  const research = await chooseModel('Research (pathways, funding checks)', suggestedResearch, stable)
  const fast = await chooseModel('Fast (course matching, follow-up answers)', suggestedFast, stable)

  say('\nRunning a tiny test request…')
  const probe = await google(`/models/${fast}:generateContent`, key, {
    method: 'POST',
    body: JSON.stringify({ contents: [{ parts: [{ text: 'Reply with the single word OK.' }] }], generationConfig: { maxOutputTokens: 256 } }),
  })
  if (!probe.ok) return fail(explainKeyError(probe.status, probe.body, key))
  ok(`${fast} answered. Gemini is working.`)

  if (!(await yes('\nUpload the key and model choices to Supabase now?'))) return say('\nNothing was uploaded.\n')

  // Temporary file outside the project, readable only by you, deleted immediately after use.
  const file = join(tmpdir(), `edupath-ai-${randomBytes(6).toString('hex')}.env`)
  try {
    writeFileSync(file, `GEMINI_API_KEY=${key}\nGEMINI_MODEL_RESEARCH=${research}\nGEMINI_MODEL_FAST=${fast}\n`, { mode: 0o600 })
    if (!supabase(['secrets', 'set', '--env-file', file])) return fail('Uploading secrets failed. Run `npx supabase@latest login` and try again.')
  } finally {
    rmSync(file, { force: true })
  }
  ok('Secrets saved in Supabase')

  if (await yes('\nDeploy the AI function now?')) {
    if (!supabase(['functions', 'deploy', 'ai'])) return fail('Deploy failed. See the message above, then run `npm run fn:deploy`.')
    ok('AI function deployed')
  }

  say(`
All set. Next:
  • Sign in to EduPath as an admin: the dashboard's "AI status" card should say Connected.
  • Try one study-pathway request.
  • To change models or replace the key later, run npm run ai:setup again.
`)
}

main().catch(error => {
  fail(error instanceof Error ? error.message : String(error))
  process.exit(1)
})
