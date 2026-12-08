// src/lib/academicGoalsApi.js
// Academic goals API
import { supabase } from './supabase'

// ============================================================
// ACADEMIC GOALS API
// ============================================================

export async function getAcademicGoals() {
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) throw new Error('Not authenticated')

  const { data, error } = await supabase
    .from('academic_goals')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })

  if (error) throw error
  return data || []
}

export async function getAcademicGoalById(id) {
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) throw new Error('Not authenticated')

  const { data, error } = await supabase
    .from('academic_goals')
    .select('*')
    .eq('id', id)
    .eq('user_id', user.id)
    .single()

  if (error) throw error
  return data
}

export async function createAcademicGoal(goalData) {
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) throw new Error('Not authenticated')

  const { data, error } = await supabase
    .from('academic_goals')
    .insert({
      ...goalData,
      user_id: user.id
    })
    .select()
    .single()

  if (error) throw error
  return data
}

export async function updateAcademicGoal(id, goalData) {
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) throw new Error('Not authenticated')

  const { data, error } = await supabase
    .from('academic_goals')
    .update(goalData)
    .eq('id', id)
    .eq('user_id', user.id)
    .select()
    .single()

  if (error) throw error
  return data
}

export async function deleteAcademicGoal(id) {
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) throw new Error('Not authenticated')

  const { error } = await supabase
    .from('academic_goals')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id)

  if (error) throw error
  return { success: true }
}

export async function toggleGoalCompletion(id, completed) {
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) throw new Error('Not authenticated')

  const { data, error } = await supabase
    .from('academic_goals')
    .update({ completed })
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

export async function getGoalStats() {
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) throw new Error('Not authenticated')

  const { count: total } = await supabase
    .from('academic_goals')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', user.id)

  const { count: completed } = await supabase
    .from('academic_goals')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', user.id)
    .eq('completed', true)

  const { count: pending } = await supabase
    .from('academic_goals')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', user.id)
    .eq('completed', false)

  // Count by category
  const { data: categoryCounts } = await supabase
    .from('academic_goals')
    .select('category')

  const categories = {}
  if (categoryCounts) {
    categoryCounts.forEach(goal => {
      const cat = goal.category || 'academic'
      categories[cat] = (categories[cat] || 0) + 1
    })
  }

  return {
    total: total || 0,
    completed: completed || 0,
    pending: pending || 0,
    byCategory: categories
  }
}

// ============================================================
// DATABASE TABLES REQUIRED
// ============================================================
// The following table must exist for this API to work:
//
// 1. academic_goals
//    - id (uuid)
//    - user_id (uuid)
//    - title (text)
//    - description (text)
//    - target_date (date)
//    - current_level (text)
//    - target_level (text)
//    - category (text)
//    - completed (boolean)
//    - created_at (timestamptz)
//    - updated_at (timestamptz)
