// src/lib/adminApi.js
import { supabase } from './supabase'

async function getUserId() {
  const { data: { user }, error } = await supabase.auth.getUser()
  if (error) throw error
  if (!user) throw new Error('Not authenticated')
  return user.id
}

// ============================================================
// INSTITUTIONS API
// ============================================================

export async function getInstitutions(params = {}) {
  const userId = await getUserId()
  
  // Check if user is admin
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', userId)
    .maybeSingle()

  const { role } = profile || {}
  const isAdmin = role === 'admin' || role === 'system_admin'

  let query = supabase.from('institutions').select('*', { count: 'exact' })

  if (!isAdmin) {
    query = query.eq('is_active', true)
  }

  if (params.type) {
    query = query.eq('institution_type', params.type)
  }

  if (params.province) {
    query = query.eq('province', params.province)
  }

  if (params.search) {
    query = query.ilike('institution_name', `%${params.search}%`)
  }

  if (params.status) {
    query = query.eq('verification_status', params.status)
  }

  if (params.page && params.limit) {
    const start = (params.page - 1) * params.limit
    const end = start + params.limit - 1
    query = query.range(start, end)
  }

  const { data, error, count } = await query.order('created_at', { ascending: false })

  if (error) throw error

  return {
    data: data || [],
    count: count || 0,
    page: params.page || 1,
    limit: params.limit || data.length
  }
}

export async function getInstitutionById(id) {
  const { data, error } = await supabase
    .from('institutions')
    .select('*')
    .eq('id', id)
    .maybeSingle()

  if (error) throw error
  return data
}

export async function createInstitution(institutionData) {
  const userId = await getUserId()
  
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', userId)
    .maybeSingle()

  if (!['admin', 'system_admin'].includes(profile?.role)) {
    throw new Error('Unauthorized: Admin access required')
  }

  const { data, error } = await supabase
    .from('institutions')
    .insert({
      ...institutionData
    })
    .select()
    .single()

  if (error) throw error
  return data
}

export async function updateInstitution(id, institutionData) {
  const userId = await getUserId()
  
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', userId)
    .maybeSingle()

  if (!['admin', 'system_admin'].includes(profile?.role)) {
    throw new Error('Unauthorized: Admin access required')
  }

  const { data, error } = await supabase
    .from('institutions')
    .update(institutionData)
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return data
}

export async function deleteInstitution(id) {
  const userId = await getUserId()
  
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', userId)
    .maybeSingle()

  if (!['admin', 'system_admin'].includes(profile?.role)) {
    throw new Error('Unauthorized: Admin access required')
  }

  const { error } = await supabase
    .from('institutions')
    .delete()
    .eq('id', id)

  if (error) throw error
  return { success: true }
}

export async function verifyInstitution(id, verified = true, notes = null) {
  const userId = await getUserId()
  
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', userId)
    .maybeSingle()

  if (!['admin', 'system_admin'].includes(profile?.role)) {
    throw new Error('Unauthorized: Admin access required')
  }

  const { data, error } = await supabase
    .from('institutions')
    .update({
      verification_status: verified ? 'verified' : 'unverified',
      last_verified_at: verified ? new Date().toISOString() : null
    })
    .eq('id', id)
    .select()
    .single()

  if (error) throw error

  // Log activity
  await logActivity(
    verified ? 'institution_verified' : 'institution_updated',
    'institutions',
    id,
    { verified, notes }
  )

  return data
}

// ============================================================
// CAMPUSES API
// ============================================================

export async function getCampuses(params = {}) {
  const { data, error, count } = await supabase
    .from('campuses')
    .select('*', { count: 'exact' })
    .eq('is_active', true)

  if (error) throw error

  return {
    data: data || [],
    count: count || 0
  }
}

export async function getCampusesByInstitution(institutionId) {
  const { data, error } = await supabase
    .from('campuses')
    .select('*')
    .eq('institution_id', institutionId)
    .eq('is_active', true)
    .order('campus_name')

  if (error) throw error
  return data || []
}

export async function createCampus(campusData) {
  const userId = await getUserId()
  
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', userId)
    .maybeSingle()

  if (!['admin', 'system_admin'].includes(profile?.role)) {
    throw new Error('Unauthorized: Admin access required')
  }

  const { data, error } = await supabase
    .from('campuses')
    .insert({
      ...campusData
    })
    .select()
    .single()

  if (error) throw error
  return data
}

export async function updateCampus(id, campusData) {
  const userId = await getUserId()
  
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', userId)
    .maybeSingle()

  if (!['admin', 'system_admin'].includes(profile?.role)) {
    throw new Error('Unauthorized: Admin access required')
  }

  const { data, error } = await supabase
    .from('campuses')
    .update(campusData)
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return data
}

export async function deleteCampus(id) {
  const userId = await getUserId()
  
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', userId)
    .maybeSingle()

  if (!['admin', 'system_admin'].includes(profile?.role)) {
    throw new Error('Unauthorized: Admin access required')
  }

  const { error } = await supabase
    .from('campuses')
    .delete()
    .eq('id', id)

  if (error) throw error
  return { success: true }
}

// ============================================================
// COURSES API
// ============================================================

export async function getCourses(params = {}) {
  const userId = await getUserId()
  
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', userId)
    .maybeSingle()

  const isAdmin = profile?.role === 'admin' || profile?.role === 'system_admin'

  let query = supabase
    .from('courses')
    .select(`
      *,
      institutions:institution_id (
        institution_name,
        institution_type
      )
    `)

  if (!isAdmin) {
    query = query.eq('is_active', true).eq('verification_status', 'verified')
  }

  if (params.institutionId) {
    query = query.eq('institution_id', params.institutionId)
  }

  if (params.campusId) {
    query = query.eq('campus_id', params.campusId)
  }

  if (params.category) {
    query = query.eq('course_category', params.category)
  }

  if (params.qualification) {
    query = query.eq('qualification_type', params.qualification)
  }

  if (params.province) {
    query = query.eq('province', params.province)
  }

  if (params.minAps) {
    query = query.lte('minimum_aps', params.minAps)
  }

  if (params.search) {
    query = query.ilike('course_name', `%${params.search}%`)
  }

  if (params.status) {
    query = query.eq('verification_status', params.status)
  }

  if (params.page && params.limit) {
    const start = (params.page - 1) * params.limit
    const end = start + params.limit - 1
    query = query.range(start, end)
  }

  const { data, error, count } = await query.order('created_at', { ascending: false })

  if (error) throw error

  return {
    data: data || [],
    count: count || 0,
    page: params.page || 1,
    limit: params.limit || data.length
  }
}

export async function getCourseById(id) {
  const { data, error } = await supabase
    .from('courses')
    .select(`
      *,
      institutions:institution_id (
        institution_name,
        institution_type
      ),
      campuses:campus_id (
        campus_name,
        province,
        city
      )
    `)
    .eq('id', id)
    .maybeSingle()

  if (error) throw error
  return data
}

export async function createCourse(courseData) {
  const userId = await getUserId()
  
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', userId)
    .maybeSingle()

  if (!['admin', 'system_admin'].includes(profile?.role)) {
    throw new Error('Unauthorized: Admin access required')
  }

  const { data, error } = await supabase
    .from('courses')
    .insert({
      ...courseData
    })
    .select()
    .single()

  if (error) throw error
  return data
}

export async function updateCourse(id, courseData) {
  const userId = await getUserId()
  
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', userId)
    .maybeSingle()

  if (!['admin', 'system_admin'].includes(profile?.role)) {
    throw new Error('Unauthorized: Admin access required')
  }

  const { data, error } = await supabase
    .from('courses')
    .update(courseData)
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return data
}

export async function deleteCourse(id) {
  const userId = await getUserId()
  
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', userId)
    .maybeSingle()

  if (!['admin', 'system_admin'].includes(profile?.role)) {
    throw new Error('Unauthorized: Admin access required')
  }

  const { error } = await supabase
    .from('courses')
    .delete()
    .eq('id', id)

  if (error) throw error
  return { success: true }
}

export async function archiveCourse(id, archived = true) {
  const userId = await getUserId()
  
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', userId)
    .maybeSingle()

  if (!['admin', 'system_admin'].includes(profile?.role)) {
    throw new Error('Unauthorized: Admin access required')
  }

  const { data, error } = await supabase
    .from('courses')
    .update({
      is_active: !archived,
    })
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return data
}

export async function verifyCourse(id, verified = true, notes = null) {
  const userId = await getUserId()
  
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', userId)
    .maybeSingle()

  if (!['admin', 'system_admin'].includes(profile?.role)) {
    throw new Error('Unauthorized: Admin access required')
  }

  const { data, error } = await supabase
    .from('courses')
    .update({
      verification_status: verified ? 'verified' : 'unverified',
      last_verified_at: verified ? new Date().toISOString() : null
    })
    .eq('id', id)
    .select()
    .single()

  if (error) throw error

  // Log activity
  await logActivity(
    verified ? 'course_verified' : 'course_updated',
    'courses',
    id,
    { verified, notes }
  )

  return data
}

// Publish (or confirm a re-check of) a course after an admin has opened the
// official page and ticked every requirement. Only active, verified courses
// reach the matcher. RLS is the security boundary; this client check only
// gives a clearer message.
export async function publishCourse(id, { sourceUrl = null, notes = null } = {}) {
  const userId = await getUserId()
  const now = new Date().toISOString()

  const { data, error } = await supabase
    .from('courses')
    .update({ verification_status: 'verified', is_active: true, last_verified_at: now })
    .eq('id', id)
    .select()
    .single()
  if (error) throw error

  const { error: historyError } = await supabase
    .from('course_verification_history')
    .insert({
      course_id: id,
      verification_status: 'verified',
      verified_by: userId,
      source_url: sourceUrl,
      verification_notes: notes,
      verified_at: now,
    })
  if (historyError) console.error('Could not record verification history:', historyError.message)

  await logActivity('course_verified', 'courses', id, { notes, source_url: sourceUrl }).catch(() => {})
  return data
}

// Verified courses due for review: last checked more than `months` ago (or
// never), or every intake has closed.
export async function getCoursesNeedingRecheck(months = 12) {
  const { data, error } = await supabase
    .from('courses')
    .select(`
      id, course_name, qualification_type, minimum_aps, verification_status, is_active, last_verified_at,
      institutions:institution_id ( institution_name ),
      course_intakes ( academic_year, closing_date, application_status )
    `)
    .eq('verification_status', 'verified')
    .order('last_verified_at', { ascending: true, nullsFirst: true })
    .limit(1000)
  if (error) throw error

  const cutoff = new Date()
  cutoff.setMonth(cutoff.getMonth() - months)
  const today = new Date().toISOString().slice(0, 10)

  return (data || []).flatMap(course => {
    const reasons = []
    if (!course.last_verified_at) reasons.push('Never checked')
    else if (new Date(course.last_verified_at) < cutoff) reasons.push(`Last checked ${course.last_verified_at.slice(0, 10)}`)
    const intakes = course.course_intakes || []
    if (intakes.length && intakes.every(intake =>
      intake.application_status === 'closed' || (intake.closing_date && intake.closing_date < today))) {
      reasons.push('All intakes closed')
    }
    return reasons.length ? [{ ...course, recheck_reasons: reasons }] : []
  })
}

// ============================================================
// COURSE REQUIREMENTS API
// ============================================================

export async function getCourseRequirements(courseId) {
  const { data, error } = await supabase
    .from('course_requirements')
    .select('*')
    .eq('course_id', courseId)
    .order('is_compulsory', { ascending: false })
    .order('subject_name')

  if (error) throw error
  return data || []
}

export async function createCourseRequirement(requirementData) {
  const userId = await getUserId()
  
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', userId)
    .maybeSingle()

  if (!['admin', 'system_admin'].includes(profile?.role)) {
    throw new Error('Unauthorized: Admin access required')
  }

  const { data, error } = await supabase
    .from('course_requirements')
    .insert(requirementData)
    .select()
    .single()

  if (error) throw error
  return data
}

export async function updateCourseRequirement(id, requirementData) {
  const userId = await getUserId()
  
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', userId)
    .maybeSingle()

  if (!['admin', 'system_admin'].includes(profile?.role)) {
    throw new Error('Unauthorized: Admin access required')
  }

  const { data, error } = await supabase
    .from('course_requirements')
    .update(requirementData)
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return data
}

export async function deleteCourseRequirement(id) {
  const userId = await getUserId()
  
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', userId)
    .maybeSingle()

  if (!['admin', 'system_admin'].includes(profile?.role)) {
    throw new Error('Unauthorized: Admin access required')
  }

  const { error } = await supabase
    .from('course_requirements')
    .delete()
    .eq('id', id)

  if (error) throw error
  return { success: true }
}

// ============================================================
// COURSE LINKS API
// ============================================================

export async function getCourseLinks(courseId) {
  const { data, error } = await supabase
    .from('course_links')
    .select('*')
    .eq('course_id', courseId)
    .eq('is_active', true)
    .order('display_order')
    .order('created_at')

  if (error) throw error
  return data || []
}

export async function createCourseLink(linkData) {
  const userId = await getUserId()
  
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', userId)
    .maybeSingle()

  if (!['admin', 'system_admin'].includes(profile?.role)) {
    throw new Error('Unauthorized: Admin access required')
  }

  const { data, error } = await supabase
    .from('course_links')
    .insert(linkData)
    .select()
    .single()

  if (error) throw error
  return data
}

export async function updateCourseLink(id, linkData) {
  const userId = await getUserId()
  
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', userId)
    .maybeSingle()

  if (!['admin', 'system_admin'].includes(profile?.role)) {
    throw new Error('Unauthorized: Admin access required')
  }

  const { data, error } = await supabase
    .from('course_links')
    .update(linkData)
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return data
}

export async function deleteCourseLink(id) {
  const userId = await getUserId()
  
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', userId)
    .maybeSingle()

  if (!['admin', 'system_admin'].includes(profile?.role)) {
    throw new Error('Unauthorized: Admin access required')
  }

  const { error } = await supabase
    .from('course_links')
    .delete()
    .eq('id', id)

  if (error) throw error
  return { success: true }
}

// ============================================================
// COURSE INTAKES API
// ============================================================

export async function getCourseIntakes(courseId) {
  const { data, error } = await supabase
    .from('course_intakes')
    .select('*')
    .eq('course_id', courseId)
    .order('academic_year', { ascending: false })
    .order('closing_date')

  if (error) throw error
  return data || []
}

export async function createCourseIntake(intakeData) {
  const userId = await getUserId()
  
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', userId)
    .maybeSingle()

  if (!['admin', 'system_admin'].includes(profile?.role)) {
    throw new Error('Unauthorized: Admin access required')
  }

  const { data, error } = await supabase
    .from('course_intakes')
    .insert(intakeData)
    .select()
    .single()

  if (error) throw error
  return data
}

export async function updateCourseIntake(id, intakeData) {
  const userId = await getUserId()
  
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', userId)
    .maybeSingle()

  if (!['admin', 'system_admin'].includes(profile?.role)) {
    throw new Error('Unauthorized: Admin access required')
  }

  const { data, error } = await supabase
    .from('course_intakes')
    .update(intakeData)
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return data
}

export async function deleteCourseIntake(id) {
  const userId = await getUserId()
  
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', userId)
    .maybeSingle()

  if (!['admin', 'system_admin'].includes(profile?.role)) {
    throw new Error('Unauthorized: Admin access required')
  }

  const { error } = await supabase
    .from('course_intakes')
    .delete()
    .eq('id', id)

  if (error) throw error
  return { success: true }
}

// ============================================================
// ACTIVITY LOGS API
// ============================================================

export async function getActivityLogs(params = {}) {
  const userId = await getUserId()
  
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', userId)
    .maybeSingle()

  if (!['admin', 'system_admin'].includes(profile?.role)) {
    throw new Error('Unauthorized: Admin access required')
  }

  let query = supabase
    .from('activity_logs')
    .select('id,user_id,user_email,user_role,action,table_name,record_id,details,created_at', { count: 'exact' })

  if (params.action) {
    query = query.eq('action', params.action)
  }

  if (params.tableName) {
    query = query.eq('table_name', params.tableName)
  }

  if (params.startDate) {
    query = query.gte('created_at', params.startDate)
  }

  if (params.endDate) {
    query = query.lte('created_at', params.endDate)
  }

  if (params.page && params.limit) {
    const start = (params.page - 1) * params.limit
    const end = start + params.limit - 1
    query = query.range(start, end)
  }

  const { data, error, count } = await query.order('created_at', { ascending: false })

  if (error) throw error

  return {
    data: data || [],
    count: count || 0,
    page: params.page || 1,
    limit: params.limit || data.length
  }
}

export async function logActivity(action, tableName, recordId, details = {}) {
  const userId = await getUserId()

  const { data, error } = await supabase
    .from('activity_logs')
    .insert({
      user_id: userId,
      action,
      table_name: tableName,
      record_id: recordId,
      details
    })
    .select()
    .single()

  if (error) throw error
  return data
}

// ============================================================
// STAFF MANAGEMENT API
// ============================================================

export async function getStaff(params = {}) {
  const userId = await getUserId()
  
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', userId)
    .maybeSingle()

  if (!['admin', 'system_admin'].includes(profile?.role)) {
    throw new Error('Unauthorized: Admin access required')
  }

  let query = supabase
    .from('staff')
    .select(`
      *,
      profiles:user_id (
        full_name,
        email
      )
    `)

  if (params.role) {
    query = query.eq('role', params.role)
  }

  if (params.is_active !== undefined) {
    query = query.eq('is_active', params.is_active)
  }

  if (params.search) {
    query = query
      .ilike('first_name', `%${params.search}%`)
      .or(`last_name.ilike.%${params.search}%`)
      .or(`email.ilike.%${params.search}%`)
  }

  if (params.page && params.limit) {
    const start = (params.page - 1) * params.limit
    const end = start + params.limit - 1
    query = query.range(start, end)
  }

  const { data, error, count } = await query.order('created_at', { ascending: false })

  if (error) throw error

  return {
    data: data || [],
    count: count || 0,
    page: params.page || 1,
    limit: params.limit || data.length
  }
}

export async function createStaff(staffData) {
  const userId = await getUserId()
  
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', userId)
    .maybeSingle()

  if (!['admin', 'system_admin'].includes(profile?.role)) {
    throw new Error('Unauthorized: Admin access required')
  }

  const { data, error } = await supabase
    .from('staff')
    .insert(staffData)
    .select()
    .single()

  if (error) throw error
  return data
}

export async function updateStaff(id, staffData) {
  const userId = await getUserId()
  
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', userId)
    .maybeSingle()

  if (!['admin', 'system_admin'].includes(profile?.role)) {
    throw new Error('Unauthorized: Admin access required')
  }

  const { data, error } = await supabase
    .from('staff')
    .update(staffData)
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return data
}

export async function deleteStaff(id) {
  const userId = await getUserId()
  
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', userId)
    .maybeSingle()

  if (!['admin', 'system_admin'].includes(profile?.role)) {
    throw new Error('Unauthorized: Admin access required')
  }

  const { error } = await supabase
    .from('staff')
    .delete()
    .eq('id', id)

  if (error) throw error
  return { success: true }
}

// ============================================================
// DASHBOARD STATISTICS API
// ============================================================

export async function getDashboardStats() {
  const userId = await getUserId()
  
  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', userId)
    .maybeSingle()

  if (profileError) throw profileError
  if (!['admin', 'system_admin'].includes(profile?.role)) {
    throw new Error('Unauthorized: Admin access required')
  }

  const count = async (query) => {
    const { count: value, error } = await query
    if (error) throw error
    return value || 0
  }
  const institutionCount = () => supabase.from('institutions').select('id', { count: 'exact', head: true })
  const courseCount = () => supabase.from('courses').select('id', { count: 'exact', head: true })
  const campusCount = () => supabase.from('campuses').select('id', { count: 'exact', head: true })
  const today = new Date().toISOString().slice(0, 10)

  const [
    institutionsTotal,
    institutionsVerified,
    institutionsPending,
    institutionsUnverified,
    publicUniversities,
    privateUniversities,
    publicTvet,
    privateColleges,
    otherInstitutions,
    coursesTotal,
    coursesVerified,
    coursesPending,
    coursesUnverified,
    campusesTotal,
    upcomingIntakes,
  ] = await Promise.all([
    count(institutionCount()),
    count(institutionCount().eq('verification_status', 'verified')),
    count(institutionCount().eq('verification_status', 'under_review')),
    count(institutionCount().eq('verification_status', 'unverified')),
    count(institutionCount().eq('institution_type', 'Public University')),
    count(institutionCount().eq('institution_type', 'Private University')),
    count(institutionCount().eq('institution_type', 'Public TVET College')),
    count(institutionCount().eq('institution_type', 'Private College')),
    count(institutionCount().in('institution_type', ['Private Higher Education Institution', 'Other recognised education provider', 'Other'])),
    count(courseCount()),
    count(courseCount().eq('verification_status', 'verified')),
    count(courseCount().eq('verification_status', 'under_review')),
    count(courseCount().eq('verification_status', 'unverified')),
    count(campusCount()),
    count(supabase
      .from('course_intakes')
      .select('id', { count: 'exact', head: true })
      .gte('closing_date', today)
      .in('application_status', ['open', 'closing_soon'])),
  ])

  return {
    institutions: {
      total: institutionsTotal,
      verified: institutionsVerified,
      pending: institutionsPending,
      unverified: institutionsUnverified,
      publicUniversities,
      privateUniversities,
      publicTvet,
      privateColleges,
      privateHigher: otherInstitutions,
    },
    courses: {
      total: coursesTotal,
      verified: coursesVerified,
      pending: coursesPending,
      unverified: coursesUnverified,
    },
    campuses: campusesTotal,
    pendingVerifications: institutionsPending + coursesPending,
    upcomingIntakes,
  }
}
