// src/lib/pathwayTasksApi.js
// Pathway tasks API
import { supabase } from './supabase'

// ============================================================
// PATHWAY TASKS API
// ============================================================

export async function getPathwayTasks(params = {}) {
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) throw new Error('Not authenticated')

  let query = supabase
    .from('pathway_tasks')
    .select(`
      *,
      funding:opportunity_id (
        id,
        provider,
        opportunity_name
      ),
      course:course_id (
        id,
        course_name
      ),
      pathway:pathway_id (
        id,
        created_at
      )
    `)
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })

  if (params.status) {
    query = query.eq('status', params.status)
  }

  if (params.priority) {
    query = query.eq('priority', params.priority)
  }

  if (params.search) {
    query = query.ilike('title', `%${params.search}%`)
  }

  if (params.page && params.limit) {
    const start = (params.page - 1) * params.limit
    const end = start + params.limit - 1
    query = query.range(start, end)
  }

  const { data, error, count } = await query

  if (error) throw error
  return {
    data: data || [],
    count: count || 0,
    page: params.page || 1,
    limit: params.limit || (data?.length || 0)
  }
}

export async function getPathwayTaskById(id) {
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) throw new Error('Not authenticated')

  const { data, error } = await supabase
    .from('pathway_tasks')
    .select(`
      *,
      funding:opportunity_id (
        id,
        provider,
        opportunity_name
      ),
      course:course_id (
        id,
        course_name
      ),
      pathway:pathway_id (
        id,
        created_at
      )
    `)
    .eq('id', id)
    .eq('user_id', user.id)
    .single()

  if (error) throw error
  return data
}

export async function createPathwayTask(taskData) {
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) throw new Error('Not authenticated')

  const { data, error } = await supabase
    .from('pathway_tasks')
    .insert({
      ...taskData,
      user_id: user.id
    })
    .select()
    .single()

  if (error) throw error
  return data
}

export async function updatePathwayTask(id, taskData) {
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) throw new Error('Not authenticated')

  const { data, error } = await supabase
    .from('pathway_tasks')
    .update(taskData)
    .eq('id', id)
    .eq('user_id', user.id)
    .select()
    .single()

  if (error) throw error
  return data
}

export async function deletePathwayTask(id) {
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) throw new Error('Not authenticated')

  const { error } = await supabase
    .from('pathway_tasks')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id)

  if (error) throw error
  return { success: true }
}

export async function toggleTaskStatus(id, status) {
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) throw new Error('Not authenticated')

  const { data, error } = await supabase
    .from('pathway_tasks')
    .update({ status })
    .eq('id', id)
    .eq('user_id', user.id)
    .select()
    .single()

  if (error) throw error
  return data
}

// ============================================================
// STATS HELPERS
// ============================================================

export async function getTaskStats() {
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) throw new Error('Not authenticated')

  const { count: total } = await supabase
    .from('pathway_tasks')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', user.id)

  const { count: completed } = await supabase
    .from('pathway_tasks')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', user.id)
    .eq('status', 'completed')

  const { count: pending } = await supabase
    .from('pathway_tasks')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', user.id)
    .eq('status', 'pending')

  const { count: inProgress } = await supabase
    .from('pathway_tasks')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', user.id)
    .eq('status', 'in_progress')

  // Count by priority
  const { data: priorityCounts } = await supabase
    .from('pathway_tasks')
    .select('priority')

  const priorities = { low: 0, medium: 0, high: 0 }
  if (priorityCounts) {
    priorityCounts.forEach(task => {
      if (task.priority) priorities[task.priority]++
    })
  }

  return {
    total: total || 0,
    completed: completed || 0,
    pending: pending || 0,
    inProgress: inProgress || 0,
    byPriority: priorities
  }
}

// ============================================================
// DATABASE TABLES REQUIRED
// ============================================================
// The following table must exist for this API to work:
//
// 1. pathway_tasks
//    - id (uuid)
//    - user_id (uuid)
//    - title (text)
//    - description (text)
//    - due_date (date)
//    - priority (text)
//    - status (text)
//    - opportunity_id (uuid)
//    - course_id (uuid)
//    - pathway_id (uuid)
//    - completed_at (timestamptz)
//    - created_at (timestamptz)
//    - updated_at (timestamptz)
