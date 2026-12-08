// src/lib/savedCoursesApi.js
// Saved courses API for learner bookmarks
import { supabase } from './supabase'

// ============================================================
// SAVED COURSES API
// ============================================================

export async function getSavedCourses(params = {}) {
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) throw new Error('Not authenticated')

  let query = supabase
    .from('saved_courses')
    .select(`
      id,
      user_id,
      course_id,
      created_at,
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
          logo_url,
          province,
          city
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
          is_compulsory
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
          application_status
        )
      )
    `)
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })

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

export async function getSavedCoursesByIds(courseIds) {
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) throw new Error('Not authenticated')

  if (!courseIds || !courseIds.length) return []

  const { data, error } = await supabase
    .from('saved_courses')
    .select(`
      id,
      course_id,
      created_at,
      courses:course_id (
        id,
        course_name,
        qualification_type,
        minimum_aps,
        institutions:institution_id (
          id,
          institution_name,
          institution_type
        )
      )
    `)
    .eq('user_id', user.id)
    .in('course_id', courseIds)
    .order('created_at', { ascending: false })

  if (error) throw error
  return data || []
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

export async function saveCourse(courseId) {
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) throw new Error('Not authenticated')

  // Check if already saved
  const isAlreadySaved = await isCourseSaved(courseId)
  if (isAlreadySaved) {
    throw new Error('This course is already saved')
  }

  const { data, error } = await supabase
    .from('saved_courses')
    .insert({
      user_id: user.id,
      course_id: courseId
    })
    .select()
    .single()

  if (error) throw error
  return data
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

export async function saveMultipleCourses(courseIds) {
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) throw new Error('Not authenticated')

  if (!courseIds || !courseIds.length) return []

  const saved = []
  const errors = []

  for (const courseId of courseIds) {
    try {
      const isAlreadySaved = await isCourseSaved(courseId)
      if (!isAlreadySaved) {
        const { data, error } = await supabase
          .from('saved_courses')
          .insert({
            user_id: user.id,
            course_id: courseId
          })
          .select()
          .single()

        if (error) throw error
        saved.push(data)
      }
    } catch (error) {
      errors.push({ courseId, error: error.message })
    }
  }

  return { saved, errors }
}

// ============================================================
// COURSE COMPARISON API
// ============================================================

export async function getCourseComparison(courseIds) {
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) throw new Error('Not authenticated')

  if (!courseIds || !courseIds.length || courseIds.length < 2) {
    throw new Error('Please select at least 2 courses for comparison')
  }

  if (courseIds.length > 3) {
    throw new Error('You can compare up to 3 courses at a time')
  }

  const { data, error } = await supabase
    .from('saved_courses')
    .select(`
      course_id,
      courses:course_id (
        id,
        course_name,
        qualification_type,
        faculty,
        department,
        course_category,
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
          logo_url,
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
          subject_name,
          minimum_percentage,
          is_compulsory,
          accepted_alternatives
        ),
        course_links:course_links (
          id,
          link_type,
          title,
          url,
          is_active,
          display_order
        ),
        course_intakes:course_intakes (
          id,
          academic_year,
          opening_date,
          closing_date,
          application_status,
          notes
        )
      )
    `)
    .eq('user_id', user.id)
    .in('course_id', courseIds)
    .order('created_at', { ascending: false })

  if (error) throw error

  // Organize courses by ID for easier comparison
  const courses = {}
  data.forEach(item => {
    courses[item.course_id] = item.courses
  })

  // Generate comparison insights
  const comparisonInsights = generateComparisonInsights(Object.values(courses))

  return {
    courses: Object.values(courses),
    insights: comparisonInsights
  }
}

function generateComparisonInsights(courses) {
  const insights = {
    apsComparison: null,
    durationComparison: null,
    provinceComparison: null,
    institutionComparison: null
  }

  // APS comparison
  if (courses.every(c => c.minimum_aps)) {
    const apsValues = courses.map(c => c.minimum_aps)
    const minAps = Math.min(...apsValues)
    const maxAps = Math.max(...apsValues)

    if (minAps === maxAps) {
      insights.apsComparison = {
        type: 'same',
        value: minAps,
        note: 'All courses have the same APS requirement'
      }
    } else {
      insights.apsComparison = {
        type: 'different',
        min: minAps,
        max: maxAps,
        note: `APS requirement ranges from ${minAps} to ${maxAps}`
      }
    }
  }

  // Duration comparison
  if (courses.every(c => c.duration_years)) {
    const durationValues = courses.map(c => c.duration_years)
    const minDuration = Math.min(...durationValues)
    const maxDuration = Math.max(...durationValues)

    if (minDuration === maxDuration) {
      insights.durationComparison = {
        type: 'same',
        value: minDuration,
        note: 'All courses have the same duration'
      }
    } else {
      insights.durationComparison = {
        type: 'different',
        min: minDuration,
        max: maxDuration,
        note: `Duration ranges from ${minDuration} to ${maxDuration} years`
      }
    }
  }

  // Province comparison
  if (courses.every(c => c.province)) {
    const provinces = [...new Set(courses.map(c => c.province))]
    if (provinces.length === 1) {
      insights.provinceComparison = {
        type: 'same',
        value: provinces[0],
        note: 'All courses are in the same province'
      }
    } else {
      insights.provinceComparison = {
        type: 'different',
        values: provinces,
        note: `Courses are in different provinces: ${provinces.join(', ')}`
      }
    }
  }

  // Institution comparison
  if (courses.every(c => c.institution_name)) {
    const institutions = [...new Set(courses.map(c => c.institution_name))]
    if (institutions.length === 1) {
      insights.institutionComparison = {
        type: 'same',
        value: institutions[0],
        note: 'All courses are from the same institution'
      }
    } else {
      insights.institutionComparison = {
        type: 'different',
        values: institutions,
        note: `Courses are from ${institutions.length} different institutions`
      }
    }
  }

  return insights
}

// ============================================================
// DATABASE TABLES REQUIRED
// ============================================================
// The following tables must exist for this API to work:
//
// 1. saved_courses (must already exist from previous migration)
//    - id (uuid)
//    - user_id (uuid)
//    - course_id (uuid)
//    - created_at (timestamptz)
//    - unique(user_id, course_id)
