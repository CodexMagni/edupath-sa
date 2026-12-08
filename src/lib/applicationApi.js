// src/lib/applicationApi.js
// Application tracking API for learner applications
import { supabase } from './supabase'

// ============================================================
// APPLICATION STATUSES
// ============================================================

export const APPLICATION_STATUSES = {
  interested: { label: 'Interested', order: 1 },
  preparing_documents: { label: 'Preparing Documents', order: 2 },
  ready_to_apply: { label: 'Ready to Apply', order: 3 },
  application_submitted: { label: 'Application Submitted', order: 4 },
  under_review: { label: 'Under Review', order: 5 },
  additional_information_required: { label: 'Additional Info Required', order: 6 },
  provisionally_accepted: { label: 'Provisionally Accepted', order: 7 },
  accepted: { label: 'Accepted', order: 8 },
  rejected: { label: 'Rejected', order: 9 },
  withdrawn: { label: 'Withdrawn', order: 10 }
}

export function getStatusLabel(status) {
  return APPLICATION_STATUSES[status]?.label || status
}

export function getStatusOrder(status) {
  return APPLICATION_STATUSES[status]?.order || 0
}

// ============================================================
// APPLICATIONS API
// ============================================================

export async function getApplications(params = {}) {
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) throw new Error('Not authenticated')

  let query = supabase
    .from('applications')
    .select(`
      *,
      courses:course_id (
        id,
        course_name,
        qualification_type,
        minimum_aps,
        institutions:institution_id (
          id,
          institution_name,
          official_website
        )
      ),
      institutions:institution_id (
        id,
        institution_name,
        official_website,
        contact_email,
        contact_number
      )
    `)
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })

  if (params.status) {
    query = query.eq('status', params.status)
  }

  if (params.year) {
    query = query.eq('application_year', params.year)
  }

  if (params.search) {
    query = query.ilike('courses.course_name', `%${params.search}%`)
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

export async function getApplicationById(id) {
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) throw new Error('Not authenticated')

  const { data, error } = await supabase
    .from('applications')
    .select(`
      *,
      courses:course_id (
        id,
        course_name,
        qualification_type,
        faculty,
        department,
        minimum_aps,
        duration_years,
        study_mode,
        province,
        campus_id,
        institutions:institution_id (
          id,
          institution_name,
          institution_type,
          official_website,
          contact_email,
          contact_number
        ),
        campuses:campus_id (
          id,
          campus_name,
          province,
          city,
          address
        ),
        course_requirements:course_requirements (
          subject_name,
          minimum_percentage,
          is_compulsory
        )
      ),
      institutions:institution_id (
        id,
        institution_name,
        official_website,
        contact_email,
        contact_number
      )
    `)
    .eq('id', id)
    .eq('user_id', user.id)
    .single()

  if (error) throw error
  return data
}

export async function createApplication(applicationData) {
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) throw new Error('Not authenticated')

  const { data, error } = await supabase
    .from('applications')
    .insert({
      ...applicationData,
      user_id: user.id
    })
    .select()
    .single()

  if (error) throw error

  // Log activity
  await logApplicationActivity(
    data.id,
    'application_created',
    null,
    data.status
  )

  return data
}

export async function updateApplication(id, applicationData) {
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) throw new Error('Not authenticated')

  const { data: existing, error: fetchError } = await supabase
    .from('applications')
    .select('status')
    .eq('id', id)
    .eq('user_id', user.id)
    .single()

  if (fetchError) throw fetchError

  const { data, error } = await supabase
    .from('applications')
    .update(applicationData)
    .eq('id', id)
    .eq('user_id', user.id)
    .select()
    .single()

  if (error) throw error

  // Log status change if applicable
  if (applicationData.status && applicationData.status !== existing.status) {
    await logApplicationActivity(
      id,
      'status_changed',
      existing.status,
      applicationData.status
    )
  }

  return data
}

export async function deleteApplication(id) {
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) throw new Error('Not authenticated')

  const { error } = await supabase
    .from('applications')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id)

  if (error) throw error
  return { success: true }
}

// ============================================================
// APPLICATION ACTIVITY LOG API
// ============================================================

export async function getApplicationActivityLog(applicationId) {
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) throw new Error('Not authenticated')

  const { data, error } = await supabase
    .from('application_activity_log')
    .select('*')
    .eq('application_id', applicationId)
    .eq('user_id', user.id)
    .order('created_at', { ascending: true })

  if (error) throw error
  return data || []
}

export async function logApplicationActivity(applicationId, action, previousStatus, newStatus, notes = null) {
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) throw new Error('Not authenticated')

  const { data, error } = await supabase
    .from('application_activity_log')
    .insert({
      user_id: user.id,
      application_id: applicationId,
      action,
      previous_status: previousStatus,
      new_status: newStatus,
      notes
    })
    .select()
    .single()

  if (error) throw error
  return data
}

// ============================================================
// APPLICATION STATISTICS API
// ============================================================

export async function getApplicationStats() {
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) throw new Error('Not authenticated')

  // Total applications
  const { count: totalApplications } = await supabase
    .from('applications')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', user.id)

  // By status
  const statusCounts = {}
  for (const status in APPLICATION_STATUSES) {
    const { count } = await supabase
      .from('applications')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .eq('status', status)
    statusCounts[status] = count || 0
  }

  // Upcoming deadlines (next 30 days)
  const today = new Date()
  const thirtyDaysLater = new Date()
  thirtyDaysLater.setDate(today.getDate() + 30)

  const { count: upcomingDeadlines } = await supabase
    .from('applications')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', user.id)
    .gte('application_deadline', today.toISOString().split('T')[0])
    .lte('application_deadline', thirtyDaysLater.toISOString().split('T')[0])
    .in('status', ['interested', 'preparing_documents', 'ready_to_apply', 'under_review'])

  // Active applications (not rejected, withdrawn, accepted)
  const { count: activeApplications } = await supabase
    .from('applications')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', user.id)
    .in('status', ['interested', 'preparing_documents', 'ready_to_apply', 'application_submitted', 'under_review'])

  // Submitted applications
  const { count: submittedApplications } = await supabase
    .from('applications')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', user.id)
    .in('status', ['application_submitted', 'under_review'])

  // Accepted applications
  const { count: acceptedApplications } = await supabase
    .from('applications')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', user.id)
    .in('status', ['provisionally_accepted', 'accepted'])

  // Rejected applications
  const { count: rejectedApplications } = await supabase
    .from('applications')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', user.id)
    .in('status', ['rejected', 'withdrawn'])

  return {
    total: totalApplications || 0,
    byStatus: statusCounts,
    upcomingDeadlines: upcomingDeadlines || 0,
    active: activeApplications || 0,
    submitted: submittedApplications || 0,
    accepted: acceptedApplications || 0,
    rejected: rejectedApplications || 0
  }
}

// ============================================================
// HELPERS
// ============================================================

export function getUpcomingDeadlines(days = 30) {
  const today = new Date()
  const future = new Date()
  future.setDate(today.getDate() + days)

  return {
    start: today.toISOString().split('T')[0],
    end: future.toISOString().split('T')[0]
  }
}

export function getStatusColor(status) {
  const colors = {
    interested: 'bg-blue-100 text-blue-800',
    preparing_documents: 'bg-amber-100 text-amber-800',
    ready_to_apply: 'bg-purple-100 text-purple-800',
    application_submitted: 'bg-indigo-100 text-indigo-800',
    under_review: 'bg-cyan-100 text-cyan-800',
    additional_information_required: 'bg-rose-100 text-rose-800',
    provisionally_accepted: 'bg-lime-100 text-lime-800',
    accepted: 'bg-emerald-100 text-emerald-800',
    rejected: 'bg-stone-100 text-stone-800',
    withdrawn: 'bg-gray-100 text-gray-800'
  }
  return colors[status] || 'bg-stone-100 text-stone-800'
}

// ============================================================
// DATABASE TABLES REQUIRED
// ============================================================
// The following tables must exist for this API to work:
//
// 1. applications
//    - id (uuid)
//    - user_id (uuid)
//    - course_id (uuid)
//    - institution_id (uuid)
//    - application_year (integer)
//    - application_url (text)
//    - application_deadline (date)
//    - application_reference (text)
//    - status (application_status enum)
//    - notes (text)
//    - documents_uploaded (jsonb)
//    - created_at (timestamptz)
//    - updated_at (timestamptz)
//
// 2. application_activity_log
//    - id (uuid)
//    - user_id (uuid)
//    - application_id (uuid)
//    - action (text)
//    - previous_status (text)
//    - new_status (text)
//    - notes (text)
//    - created_at (timestamptz)
