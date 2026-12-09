import { FunctionsFetchError, FunctionsHttpError, FunctionsRelayError } from '@supabase/supabase-js'
import { supabase } from './supabase'

// One place for every Supabase Edge Function call.
//
// Before calling, it checks there is a signed-in session and refreshes the access
// token when it is about to expire (a tab left open for hours is the usual cause
// of "401 Unauthorized"). If the server still answers 401, it refreshes once and
// retries. If that fails too, the session is cleared so the app sends the user to
// sign in again, instead of failing on every click.
//
// Errors are thrown as FunctionCallError with a plain-language message and the
// HTTP status, so pages can show `error.message` directly.

export class FunctionCallError extends Error {
  constructor(message, status = null, code = null) {
    super(message)
    this.name = 'FunctionCallError'
    this.status = status
    this.code = code
  }
}

const REFRESH_MARGIN_MS = 60_000

async function currentSession({ forceRefresh = false } = {}) {
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) return null

  const expiresAt = (session.expires_at ?? 0) * 1000
  if (!forceRefresh && expiresAt - Date.now() > REFRESH_MARGIN_MS) return session

  const { data, error } = await supabase.auth.refreshSession()
  if (error || !data?.session) return null
  return data.session
}

async function readErrorBody(response) {
  if (!(response instanceof Response)) return null
  try {
    const body = await response.clone().json()
    return typeof body?.error === 'string' ? body.error : (typeof body?.message === 'string' ? body.message : null)
  } catch {
    return null
  }
}

function friendlyMessage(status, serverMessage) {
  if (status === 401) return 'Your session has expired. Please sign in again.'
  if (status === 403) return serverMessage || 'You do not have permission to do this.'
  if (status === 404) return 'This feature is not available on the server yet. Please try again later.'
  if (status === 413) return 'That request is too large. Try sending less at once.'
  if (status === 429) return serverMessage || 'Too many requests right now. Wait a minute and try again.'
  if (status >= 500) return serverMessage || 'The server had a problem. Please try again in a moment.'
  return serverMessage || 'The request could not be completed. Please check your details and try again.'
}

async function invokeOnce(name, body, session) {
  const { data, error } = await supabase.functions.invoke(name, {
    body,
    headers: { Authorization: `Bearer ${session.access_token}` },
  })
  if (!error) {
    if (data && typeof data === 'object' && typeof data.error === 'string') {
      return { failure: new FunctionCallError(data.error, 400) }
    }
    return { data }
  }

  if (error instanceof FunctionsHttpError) {
    const status = error.context?.status ?? null
    const serverMessage = await readErrorBody(error.context)
    return { failure: new FunctionCallError(friendlyMessage(status, serverMessage), status), status }
  }
  if (error instanceof FunctionsRelayError) {
    return { failure: new FunctionCallError('The server could not be reached. Please try again in a moment.', 502, 'relay') }
  }
  if (error instanceof FunctionsFetchError) {
    const offline = typeof navigator !== 'undefined' && navigator.onLine === false
    return {
      failure: new FunctionCallError(
        offline
          ? 'You are offline. Check your internet connection and try again.'
          : 'Could not reach the EduPath server. Check your connection and try again.',
        null,
        'network',
      ),
    }
  }
  return { failure: new FunctionCallError(error.message || 'The request failed. Please try again.') }
}

export async function invokeFunction(name, body = {}) {
  let session = await currentSession()
  if (!session) {
    throw new FunctionCallError('Please sign in to continue.', 401, 'signed_out')
  }

  let result = await invokeOnce(name, body, session)

  if (result.status === 401) {
    session = await currentSession({ forceRefresh: true })
    if (session) result = await invokeOnce(name, body, session)
    if (!session || result.status === 401) {
      // The session cannot be recovered: clear it so protected pages send the
      // user to the sign-in page.
      await supabase.auth.signOut({ scope: 'local' }).catch(() => {})
      throw new FunctionCallError('Your session has expired. Please sign in again.', 401, 'session_expired')
    }
  }

  if (result.failure) throw result.failure
  return result.data
}
