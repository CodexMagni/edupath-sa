import { test } from 'node:test'
import assert from 'node:assert/strict'
import { explainKeyError, stableTextModels, suggestModels } from './gemini-models.mjs'

const gen = ['generateContent']
const MODELS = [
  { name: 'models/gemini-3.6-flash', supportedGenerationMethods: gen },
  { name: 'models/gemini-3.5-flash', supportedGenerationMethods: gen },
  { name: 'models/gemini-3.5-flash-lite', supportedGenerationMethods: gen },
  { name: 'models/gemini-3.1-pro-preview', supportedGenerationMethods: gen },
  { name: 'models/gemini-flash-latest', supportedGenerationMethods: gen },
  { name: 'models/gemini-2.5-flash-preview-tts', supportedGenerationMethods: gen },
  { name: 'models/gemini-embedding-001', supportedGenerationMethods: ['embedContent'] },
  { name: 'models/gemma-3-27b-it', supportedGenerationMethods: gen },
  { name: 'models/gemini-2.0-flash-001', supportedGenerationMethods: gen },
]

test('keeps only stable Gemini text models, newest first', () => {
  assert.deepEqual(stableTextModels(MODELS).map(m => m.id), [
    'gemini-3.6-flash',
    'gemini-3.5-flash',
    'gemini-3.5-flash-lite',
    'gemini-2.0-flash-001',
  ])
})

test('suggests newest Flash for research and newest Flash-Lite for fast', () => {
  const { research, fast } = suggestModels(MODELS)
  assert.equal(research, 'gemini-3.6-flash')
  assert.equal(fast, 'gemini-3.5-flash-lite')
})

test('falls back to the research model when no Flash-Lite exists', () => {
  const { research, fast } = suggestModels([{ name: 'models/gemini-3.6-flash', supportedGenerationMethods: gen }])
  assert.equal(research, 'gemini-3.6-flash')
  assert.equal(fast, 'gemini-3.6-flash')
})

test('returns nulls when no stable model is available', () => {
  const { research, fast, stable } = suggestModels([{ name: 'models/gemini-3.1-pro-preview', supportedGenerationMethods: gen }])
  assert.equal(research, null)
  assert.equal(fast, null)
  assert.deepEqual(stable, [])
})

test('explains AQ. keys and common Google errors in plain language', () => {
  assert.match(explainKeyError(401, '', 'AQ.abc'), /AIza/)
  assert.match(explainKeyError(401, { error: { status: 'ACCESS_TOKEN_TYPE_UNSUPPORTED' } }, 'AIzaX'), /AIza/)
  assert.match(explainKeyError(400, 'API key not valid', 'AIzaX'), /not valid/)
  assert.match(explainKeyError(403, 'SERVICE_DISABLED', 'AIzaX'), /not enabled/)
  assert.match(explainKeyError(429, '', 'AIzaX'), /billing/)
})
