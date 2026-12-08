import { supabase } from './supabase'

export async function ensureProfile(user) {
  if (!user?.id) throw new Error('Sign in to create your student profile.')

  const metadataName = user.user_metadata?.full_name
  const fullName = typeof metadataName === 'string' && metadataName.trim()
    ? metadataName.trim()
    : typeof user.email === 'string' && user.email.includes('@')
      ? user.email.split('@')[0]
      : null

  const { error } = await supabase
    .from('profiles')
    .upsert(
      { id: user.id, full_name: fullName },
      { onConflict: 'id', ignoreDuplicates: true },
    )

  if (error) {
    throw new Error(`Could not initialize your student profile: ${error.message}`)
  }
}
