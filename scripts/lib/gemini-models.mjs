// Helpers for `npm run ai:setup`: interpret the Gemini models list and key errors.
// Pure functions (no network) so they can be unit-tested.

// Variants that are not general text models, or are not stable enough for production.
const EXCLUDE = /(preview|exp|latest|tts|image|audio|live|embedding|thinking|learnlm|gemma|aqa|robotics|computer-use|native|veo|imagen|nano)/i
const PATTERN = /^gemini-(\d+(?:\.\d+)?)-(pro|flash-lite|flash)(?:-(\d{3}))?$/

/** Stable Gemini text models from a `GET /v1beta/models` response, newest first. */
export function stableTextModels(models) {
  return (models ?? [])
    .filter(model => model?.supportedGenerationMethods?.includes('generateContent'))
    .map(model => String(model.name ?? '').replace(/^models\//, ''))
    .filter(id => id && !EXCLUDE.test(id))
    .map(id => {
      const match = id.match(PATTERN)
      return match ? { id, version: Number(match[1]), tier: match[2], revision: Number(match[3] ?? 0) } : null
    })
    .filter(Boolean)
    .sort((a, b) => b.version - a.version || b.revision - a.revision || a.id.localeCompare(b.id))
}

/**
 * Suggest a research model (newest Flash: good grounding quality at low cost) and a
 * fast model (newest Flash-Lite, falling back to Flash). Returns null ids if nothing fits.
 */
export function suggestModels(models) {
  const stable = stableTextModels(models)
  const newest = tier => stable.find(model => model.tier === tier)?.id ?? null
  const research = newest('flash') ?? newest('pro')
  const fast = newest('flash-lite') ?? research
  return { research, fast, stable: stable.map(model => model.id) }
}

/** Plain-language explanation for a failed key check. */
export function explainKeyError(status, body, key) {
  const text = typeof body === 'string' ? body : JSON.stringify(body ?? {})
  if (key.startsWith('AQ.') || /ACCESS_TOKEN_TYPE_UNSUPPORTED/.test(text)) {
    return 'This is an "AQ." key, which the Gemini API rejects. Create a standard key (it starts with "AIza") in Google AI Studio. If needed, restrict it to the Generative Language API.'
  }
  if (status === 400 && /API_KEY_INVALID|API key not valid/i.test(text)) {
    return 'Google says this key is not valid. Check that you copied the whole key, or create a new one.'
  }
  if (status === 403 && /SERVICE_DISABLED|has not been used|is disabled/i.test(text)) {
    return 'The Generative Language API is not enabled for this key\'s project. Enable it in Google Cloud Console > APIs & Services > Library.'
  }
  if (status === 403) {
    return 'The key is not allowed to use the Gemini API. In the key\'s settings, set API restrictions to "Generative Language API" (not Vertex AI).'
  }
  if (status === 401) {
    return 'Google rejected the key (401). Create a new standard "AIza" key restricted to "Generative Language API".'
  }
  if (status === 429) {
    return 'The key may have reached its model or free-tier quota. Check current limits in Google AI Studio; paid-tier use may require billing.'
  }
  return `Google returned an unexpected error (${status}).`
}
