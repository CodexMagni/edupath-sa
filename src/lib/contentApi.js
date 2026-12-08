import { supabase } from './supabase'

async function getCurrentUserId() {
  const { data: { user }, error } = await supabase.auth.getUser()
  if (error) throw error
  if (!user) throw new Error('You must sign in to manage educational content.')
  return user.id
}

export async function getEducationalContent(filters = {}) {
  let query = supabase
    .from('educational_content')
    .select('id,title,summary,body,content_type,status,created_by,reviewed_by,published_at,created_at,updated_at')
    .order('updated_at', { ascending: false })

  if (filters.contentType) query = query.eq('content_type', filters.contentType)
  if (filters.status) query = query.eq('status', filters.status)
  if (filters.search) query = query.ilike('title', `%${filters.search}%`)

  const { data, error } = await query
  if (error) throw error
  return data || []
}

export async function createEducationalContent(content) {
  const userId = await getCurrentUserId()
  const { data, error } = await supabase
    .from('educational_content')
    .insert({ ...content, created_by: userId, status: 'draft' })
    .select()
    .single()

  if (error) throw error
  return data
}

export async function updateEducationalContent(id, content) {
  const { data, error } = await supabase
    .from('educational_content')
    .update(content)
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return data
}

export async function submitEducationalContent(id) {
  return updateEducationalContent(id, { status: 'pending_review' })
}

export async function reviewEducationalContent(id, status) {
  if (!['draft', 'published', 'archived'].includes(status)) {
    throw new Error('Invalid content review status.')
  }
  const userId = await getCurrentUserId()
  const { data, error } = await supabase
    .from('educational_content')
    .update({
      status,
      reviewed_by: userId,
      published_at: status === 'published' ? new Date().toISOString() : null,
    })
    .eq('id', id)
    .eq('status', 'pending_review')
    .select()
    .single()

  if (error) throw error
  return data
}

export async function deleteEducationalContent(id) {
  const { error } = await supabase
    .from('educational_content')
    .delete()
    .eq('id', id)

  if (error) throw error
  return { success: true }
}
