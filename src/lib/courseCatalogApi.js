// src/lib/courseCatalogApi.js
// Learner-facing API for course catalogue and institution directory
import { supabase } from './supabase'

// ============================================================
// INSTITUTIONS API
// ============================================================

export async function getInstitutions(params = {}) {
  // Learners can only view active and verified institutions
  let query = supabase
    .from('institutions')
    .select(`
      *,
      campuses:campuses (
        id,
        campus_name,
        province,
        city
      )
    `)
    .eq('is_active', true)
    .eq('verification_status', 'verified')

  if (params.type) {
    query = query.eq('institution_type', params.type)
  }

  if (params.province) {
    query = query.eq('province', params.province)
  }

  if (params.search) {
    query = query.ilike('institution_name', `%${params.search}%`)
  }

  if (params.page && params.limit) {
    const start = (params.page - 1) * params.limit
    const end = start + params.limit - 1
    query = query.range(start, end)
  }

  const { data, error, count } = await query.order('institution_name')

  if (error) throw error

  return {
    data: data || [],
    count: count || 0,
    page: params.page || 1,
    limit: params.limit || (data?.length || 0)
  }
}

export async function getInstitutionById(id) {
  const { data, error } = await supabase
    .from('institutions')
    .select(`
      *,
      campuses:campuses (
        id,
        campus_name,
        province,
        city,
        address
      ),
      courses:courses (
        id,
        course_name,
        qualification_type,
        faculty,
        department,
        course_category,
        duration_years,
        study_mode,
        minimum_aps,
        province,
        campus_id,
        is_active,
        verification_status,
        course_intakes:course_intakes (
          id,
          academic_year,
          opening_date,
          closing_date,
          application_status
        )
      )
    `)
    .eq('id', id)
    .eq('is_active', true)
    .eq('verification_status', 'verified')
    .single()

  if (error) throw error
  return data
}

export async function getInstitutionCourses(institutionId) {
  const { data, error } = await supabase
    .from('courses')
    .select(`
      *,
      campuses:campus_id (
        campus_name
      )
    `)
    .eq('institution_id', institutionId)
    .eq('is_active', true)
    .eq('verification_status', 'verified')
    .order('course_name')

  if (error) throw error
  return data || []
}

// ============================================================
// CAMPUSES API
// ============================================================

export async function getCampuses(params = {}) {
  let query = supabase
    .from('campuses')
    .select(`
      *,
      institutions:institution_id (
        id,
        institution_name,
        institution_type,
        province
      )
    `)
    .eq('is_active', true)

  if (params.institutionId) {
    query = query.eq('institution_id', params.institutionId)
  }

  if (params.province) {
    query = query.eq('province', params.province)
  }

  if (params.search) {
    query = query.ilike('campus_name', `%${params.search}%`)
  }

  const { data, error, count } = await query.order('campus_name')

  if (error) throw error

  return {
    data: data || [],
    count: count || 0
  }
}

// ============================================================
// COURSES API
// ============================================================

export async function getCourses(params = {}) {
  let query = supabase
    .from('courses')
    .select(`
      *,
      institutions:institution_id (
        id,
        institution_name,
        institution_type,
        official_website,
        logo_url,
        province,
        city
      ),
      campuses:campus_id (
        id,
        campus_name,
        province,
        city
      ),
      course_intakes:course_intakes (
        id,
        academic_year,
        opening_date,
        closing_date,
        application_status
      )
    `)
    .eq('is_active', true)
    .eq('verification_status', 'verified')

  // Search filters
  if (params.search) {
    query = query.or(`course_name.ilike.%${params.search}%,institutions.institution_name.ilike.%${params.search}%`)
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

  if (params.studyMode) {
    query = query.eq('study_mode', params.studyMode)
  }

  if (params.minAps) {
    query = query.lte('minimum_aps', params.minAps)
  }

  if (params.maxAps) {
    query = query.gte('minimum_aps', params.maxAps)
  }

  if (params.province) {
    query = query.eq('province', params.province)
  }

  if (params.institutionType) {
    query = query.eq('institutions.institution_type', params.institutionType)
  }

  if (params.year) {
    query = query.eq('course_intakes.academic_year', params.year)
  }

  if (params.page && params.limit) {
    const start = (params.page - 1) * params.limit
    const end = start + params.limit - 1
    query = query.range(start, end)
  }

  const { data, error, count } = await query.order('course_name')

  if (error) throw error

  return {
    data: data || [],
    count: count || 0,
    page: params.page || 1,
    limit: params.limit || (data?.length || 0)
  }
}

export async function getCourseById(id) {
  const { data, error } = await supabase
    .from('courses')
    .select(`
      *,
      institutions:institution_id (
        id,
        institution_name,
        institution_type,
        official_website,
        logo_url,
        province,
        city,
        physical_address,
        contact_email,
        contact_number,
        general_application_url
      ),
      campuses:campus_id (
        id,
        campus_name,
        province,
        city,
        address
      ),
      course_requirements:course_requirements (
        id,
        subject_name,
        minimum_percentage,
        is_compulsory,
        accepted_alternatives,
        requirement_description,
        source_url
      ),
      course_links:course_links (
        id,
        link_type,
        title,
        url,
        is_active
      ),
      course_intakes:course_intakes (
        id,
        academic_year,
        opening_date,
        closing_date,
        application_status,
        notes
      )
    `)
    .eq('id', id)
    .eq('is_active', true)
    .eq('verification_status', 'verified')
    .single()

  if (error) throw error
  return data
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

// ============================================================
// COURSE LINKS API
// ============================================================

export async function getCourseLinks(courseId) {
  const { data, error } = await supabase
    .from('course_links')
    .select('*')
    .eq('course_id', courseId)
    .eq('is_active', true)
    .order('link_type')

  if (error) throw error
  return data || []
}

// ============================================================
// INTAKES API
// ============================================================

export async function getCourseIntakes(courseId) {
  const { data, error } = await supabase
    .from('course_intakes')
    .select('*')
    .eq('course_id', courseId)
    .order('academic_year', { ascending: false })

  if (error) throw error
  return data || []
}

export async function getUpcomingIntakes(params = {}) {
  const today = new Date().toISOString().split('T')[0]
  
  let query = supabase
    .from('course_intakes')
    .select(`
      *,
      courses:course_id (
        id,
        course_name,
        qualification_type,
        institutions:institution_id (
          institution_name
        )
      )
    `)
    .gte('closing_date', today)
    .eq('application_status', 'open')
    .order('closing_date')

  if (params.courseId) {
    query = query.eq('course_id', params.courseId)
  }

  if (params.institutionId) {
    query = query.eq('courses.institution_id', params.institutionId)
  }

  const { data, error } = await query.limit(50)

  if (error) throw error
  return data || []
}

// ============================================================
// COURSE CATEGORIES API
// ============================================================

export async function getCourseCategories() {
  const { data, error } = await supabase
    .from('course_categories')
    .select('*')
    .eq('is_active', true)
    .order('category_name')

  if (error) throw error
  return data || []
}

// ============================================================
// INSTITUTION TYPES
// ============================================================

export function getInstitutionTypes() {
  return [
    { value: 'Public University', label: 'Public University' },
    { value: 'Private University', label: 'Private University' },
    { value: 'Public TVET College', label: 'Public TVET College' },
    { value: 'Private College', label: 'Private College' },
    { value: 'Private Higher Education Institution', label: 'Private Higher Education Institution' },
    { value: 'Other', label: 'Other' }
  ]
}

export function getQualificationTypes() {
  return [
    { value: 'Certificate', label: 'Certificate' },
    { value: 'Diploma', label: 'Diploma' },
    { value: 'Degree (Bachelor)', label: 'Degree (Bachelor)' },
    { value: 'Honours Degree', label: 'Honours Degree' },
    { value: "Master's Degree", label: "Master's Degree" },
    { value: 'Doctoral Degree', label: 'Doctoral Degree' },
    { value: 'Short Course', label: 'Short Course' },
    { value: 'Micro-credential', label: 'Micro-credential' }
  ]
}

export function getStudyModes() {
  return [
    { value: 'Full-time', label: 'Full-time' },
    { value: 'Part-time', label: 'Part-time' },
    { value: 'Distance', label: 'Distance' },
    { value: 'Blended', label: 'Blended' }
  ]
}

export function getProvinces() {
  return [
    'Eastern Cape',
    'Free State',
    'Gauteng',
    'KwaZulu-Natal',
    'Limpopo',
    'Mpumalanga',
    'North West',
    'Northern Cape',
    'Western Cape'
  ]
}

// ============================================================
// SAVED COURSES API
// ============================================================

export async function getSavedCourses() {
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) throw new Error('Not authenticated')

  const { data, error } = await supabase
    .from('saved_courses')
    .select(`
      *,
      courses:course_id (
        id,
        course_name,
        qualification_type,
        institutions:institution_id (
          institution_name
        )
      )
    `)
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })

  if (error) throw error
  return data || []
}

export async function saveCourse(courseId) {
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) throw new Error('Not authenticated')

  const { error } = await supabase
    .from('saved_courses')
    .insert({
      user_id: user.id,
      course_id: courseId
    })
    .onConflict('user_id, course_id')
    .ignore()

  if (error) throw error
  return { success: true }
}

export async function unsaveCourse(courseId) {
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) throw new Error('Not authenticated')

  const { error } = await supabase
    .from('saved_courses')
    .delete()
    .eq('user_id', user.id)
    .eq('course_id', courseId)

  if (error) throw error
  return { success: true }
}

export async function isCourseSaved(courseId) {
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) return false

  const { data, error } = await supabase
    .from('saved_courses')
    .select('id')
    .eq('user_id', user.id)
    .eq('course_id', courseId)
    .maybeSingle()

  if (error) return false
  return !!data
}

// ============================================================
// APPLICATION INTENT API
// ============================================================

export async function recordApplicationIntent(courseId) {
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) throw new Error('Not authenticated')

  const { error } = await supabase
    .from('application_intents')
    .insert({
      user_id: user.id,
      course_id: courseId,
      intent_date: new Date().toISOString()
    })
    .onConflict('user_id, course_id')
    .update({ intent_date: new Date().toISOString() })

  if (error) throw error
  return { success: true }
}

// ============================================================
// DATABASE TABLES REQUIRED
// ============================================================
// The following tables must exist for this API to work:
//
// 1. saved_courses (for learner bookmarks)
//    - id (uuid)
//    - user_id (uuid)
//    - course_id (uuid)
//    - created_at (timestamptz)
//    - unique(user_id, course_id)
//
// 2. application_intents (for tracking application interest)
//    - id (uuid)
//    - user_id (uuid)
//    - course_id (uuid)
//    - intent_date (timestamptz)
//    - unique(user_id, course_id)
