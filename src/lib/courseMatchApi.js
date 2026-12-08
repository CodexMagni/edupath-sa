// src/lib/courseMatchApi.js
// Database-first course matching API for AI recommendations
import { supabase } from './supabase'
import { calculateApsVariants, markToAps } from './aps'

// ============================================================
// RULES-BASED MATCHING (no AI)
// ============================================================

// Runs the match_courses() database function for the signed-in learner, using
// their saved subjects and Academic Profile preferences. Returns one row per
// active, verified course: status (qualifies | close | not_eligible), score,
// aps, aps_required, subjects_met and subjects_short.
export async function matchCourses(courseIds = null) {
  const { data, error } = await supabase.rpc('match_courses', { course_ids: courseIds })
  if (error) throw error
  return data || []
}

// ============================================================
// LEARNER PROFILE RETRIEVAL
// ============================================================

export async function getLearnerProfile(userId) {
  if (!userId) throw new Error('User ID is required')

  const { data: profile, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single()

  if (error) throw error
  return profile
}

export async function getLearnerSubjects(userId) {
  if (!userId) throw new Error('User ID is required')

  const { data: subjects, error } = await supabase
    .from('student_subjects')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: true })

  if (error) throw error
  return subjects || []
}

export async function getLearnerCareerInterests(userId) {
  if (!userId) throw new Error('User ID is required')

  const profile = await getLearnerProfile(userId)
  return {
    interests: profile?.career_interests || '',
    careerGoals: profile?.career_goals || '',
    province: profile?.province || '',
    studyStartYear: profile?.intended_study_year || new Date().getFullYear() + 1,
  }
}

// ============================================================
// COURSE DATABASE FILTERING
// ============================================================

export async function filterCoursesByLearnerProfile(learnerProfile) {
  const {
    subjects,
    province,
    institutionType,
    qualificationType,
    studyMode,
    careerInterests,
    year,
  } = learnerProfile

  let query = supabase
    .from('courses')
    .select(`
      id,
      institution_id,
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
    .eq('is_active', true)
    .eq('verification_status', 'verified')

  // Province filter
  if (province) {
    query = query.eq('province', province)
  }

  // Institution type filter (join with institutions)
  if (institutionType) {
    query = query.eq('institutions.institution_type', institutionType)
  }

  // Qualification type filter
  if (qualificationType) {
    query = query.eq('qualification_type', qualificationType)
  }

  // Study mode filter
  if (studyMode) {
    query = query.eq('study_mode', studyMode)
  }

  // Intake year filter
  if (year) {
    query = query.eq('course_intakes.academic_year', year)
  }

  const { data: courses, error } = await query
    .order('minimum_aps', { ascending: true, nullsFirst: false })
    .limit(50)

  if (error) throw error
  return courses || []
}

export async function getCoursesByIds(courseIds) {
  if (!courseIds || !courseIds.length) return []

  const { data: courses, error } = await supabase
    .from('courses')
    .select(`
      id,
      institution_id,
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
    .in('id', courseIds)
    .eq('is_active', true)
    .eq('verification_status', 'verified')

  if (error) throw error
  return courses || []
}

// ============================================================
// COURSE MATCHING LOGIC
// ============================================================

export function calculateSubjectMatch(courseRequirements, learnerSubjects) {
  if (!courseRequirements || !courseRequirements.length) return { matched: [], missing: [], score: 0 }

  const learnerSubjectMap = new Map(
    learnerSubjects.map(s => [s.subject.toLowerCase(), s.mark])
  )

  const matched = []
  const missing = []

  courseRequirements.forEach(req => {
    const learnerMark = learnerSubjectMap.get(req.subject_name.toLowerCase())

    if (learnerMark !== undefined) {
      if (learnerMark >= req.minimum_percentage) {
        matched.push({
          subject: req.subject_name,
          learnerMark,
          requiredMark: req.minimum_percentage,
          isCompulsory: req.is_compulsory,
        })
      } else {
        missing.push({
          subject: req.subject_name,
          learnerMark,
          requiredMark: req.minimum_percentage,
          isCompulsory: req.is_compulsory,
          gap: req.minimum_percentage - learnerMark,
        })
      }
    } else {
      missing.push({
        subject: req.subject_name,
        learnerMark: null,
        requiredMark: req.minimum_percentage,
        isCompulsory: req.is_compulsory,
        missing: true,
      })
    }
  })

  // Calculate score
  const totalRequirements = courseRequirements.length
  const matchedCount = matched.length
  const missingCompulsory = missing.filter(r => r.isCompulsory).length

  let score = 0
  if (totalRequirements > 0) {
    score = Math.round((matchedCount / totalRequirements) * 100)
    // Penalize missing compulsory requirements
    score = Math.max(0, score - (missingCompulsory * 15))
  }

  return { matched, missing, score }
}

export function calculateApsMatch(courseMinimumAps, learnerAps) {
  if (!courseMinimumAps || !learnerAps) return { matched: false, score: 0, gap: null }

  // Use best-six-no-lo variant
  const learnerBestAps = learnerAps.variants.find(v => v.key === 'best-six-no-lo')?.score || 0

  const matched = learnerBestAps >= courseMinimumAps
  const gap = matched ? 0 : courseMinimumAps - learnerBestAps

  // Score calculation
  let score = 0
  if (learnerBestAps >= courseMinimumAps) {
    score = Math.round((learnerBestAps / courseMinimumAps) * 100)
    score = Math.min(100, score)
  } else {
    score = Math.round((learnerBestAps / courseMinimumAps) * 70)
  }

  return { matched, score, gap, learnerBestAps, courseMinimumAps }
}

export function calculatePreferenceMatch(learner, course) {
  let score = 50 // Base score

  // Province preference match
  if (learner.province && course.province === learner.province) {
    score += 20
  }

  // Institution type match
  if (learner.institutionType && course.institution_type === learner.institutionType) {
    score += 15
  }

  // Study mode match
  if (learner.studyMode && course.study_mode === learner.studyMode) {
    score += 15
  }

  return Math.min(100, score)
}

export function categorizeMatch(subjectMatch, apsMatch, preferenceMatch) {
  const subjectScore = subjectMatch.score
  const apsScore = apsMatch.score
  const totalScore = Math.round((subjectScore * 0.5) + (apsScore * 0.3) + (preferenceMatch * 0.2))

  const hasMissingCompulsory = subjectMatch.missing.some(r => r.isCompulsory)
  const hasApsGap = apsMatch.gap > 0

  let category = 'potential_match'

  if (subjectScore >= 80 && apsScore >= 90 && !hasMissingCompulsory) {
    category = 'strong_match'
  } else if (hasMissingCompulsory || (apsMatch.gap > 3 && !hasApsGap)) {
    category = 'requirements_not_met'
  } else if (subjectScore < 50 || apsScore < 50) {
    category = 'requirements_not_met'
  }

  return { category, totalScore }
}

// ============================================================
// COMPLETE COURSE MATCHING
// ============================================================

export async function matchCourseToLearner(course, learner) {
  const {
    subjects,
    aps,
    province,
    institutionType,
    studyMode,
  } = learner

  // Get course requirements
  const courseRequirements = course.course_requirements || []

  // Calculate subject match
  const subjectMatch = calculateSubjectMatch(courseRequirements, subjects)

  // Calculate APS match
  const apsMatch = calculateApsMatch(course.minimum_aps, aps)

  // Calculate preference match
  const preferenceMatch = calculatePreferenceMatch(learner, course)

  // Categorize match
  const { category, totalScore } = categorizeMatch(subjectMatch, apsMatch, preferenceMatch)

  // Build match details
  const matchDetails = {
    subject_score: subjectMatch.score,
    aps_score: apsMatch.score,
    preference_score: preferenceMatch,
    total_score: totalScore,
    subject_matched_count: subjectMatch.matched.length,
    subject_missing_count: subjectMatch.missing.length,
    aps_gap: apsMatch.gap,
    province_match: learner.province === course.province,
    institution_type_match: institutionType ? institutionType === course.institution_type : null,
    study_mode_match: studyMode ? studyMode === course.study_mode : null,
  }

  // Build warnings
  const warnings = []
  if (subjectMatch.missing.some(r => r.isCompulsory)) {
    warnings.push('Some compulsory subjects are missing')
  }
  if (apsMatch.gap > 0) {
    warnings.push(`APS gap of ${apsMatch.gap} points`)
  }
  if (!course.verification_status || course.verification_status !== 'verified') {
    warnings.push('Course may not be verified')
  }

  // Build missing requirements list
  const missingRequirements = subjectMatch.missing.map(m => ({
    subject: m.subject,
    required: m.requiredMark,
    learner: m.learnerMark,
    missing: m.missing,
    isCompulsory: m.isCompulsory,
  }))

  return {
    course_id: course.id,
    course_name: course.course_name,
    institution_name: course.institution_name,
    institution_type: course.institution_type,
    qualification_type: course.qualification_type,
    province: course.province,
    study_mode: course.study_mode,
    minimum_aps: course.minimum_aps,
    category,
    score: totalScore,
    reasons: buildMatchReasons(subjectMatch, apsMatch, preferenceMatch, category),
    matching_subjects: subjectMatch.matched.map(m => m.subject),
    missing_requirements: missingRequirements,
    warnings,
    details: matchDetails,
  }
}

function buildMatchReasons(subjectMatch, apsMatch, preferenceMatch, category) {
  const reasons = []

  if (category === 'strong_match') {
    reasons.push('You meet most or all known academic requirements')
  }

  if (subjectMatch.matched.length > 0) {
    reasons.push(`Strong match in ${subjectMatch.matched.length} subjects`)
  }

  if (apsMatch.matched) {
    reasons.push('Your APS meets or exceeds the minimum requirement')
  } else if (apsMatch.score > 60) {
    reasons.push('Your APS is close to the minimum requirement')
  }

  if (preferenceMatch >= 80) {
    reasons.push('Good alignment with your province and study preferences')
  }

  if (category === 'requirements_not_met') {
    reasons.push('Some requirements may not be met based on your profile')
  }

  if (category === 'potential_match') {
    reasons.push('You appear suitable, but some admission information may require confirmation')
  }

  return reasons
}

// ============================================================
// SAVE RECOMMENDATIONS
// ============================================================

export async function saveRecommendationHistory(userId, profileSnapshot, recommendations) {
  if (!userId) throw new Error('User ID is required')
  if (!profileSnapshot) throw new Error('Profile snapshot is required')
  if (!recommendations) throw new Error('Recommendations are required')

  const { data, error } = await supabase
    .from('recommendation_history')
    .insert({
      user_id: userId,
      profile_snapshot: profileSnapshot,
      recommendations: recommendations,
    })
    .select()
    .single()

  if (error) throw error
  return data
}

export async function saveCourseMatches(userId, recommendationId, courseMatches) {
  if (!userId) throw new Error('User ID is required')
  if (!recommendationId) throw new Error('Recommendation ID is required')
  if (!courseMatches || !courseMatches.length) return []

  const matches = courseMatches.map(match => ({
    user_id: userId,
    recommendation_id: recommendationId,
    course_id: match.course_id,
    match_category: match.category,
    match_score: match.score,
    match_details: match.details || {},
  }))

  const { data, error } = await supabase
    .from('course_matches')
    .insert(matches)
    .select()

  if (error) throw error
  return data
}

export async function getRecommendationHistory(userId, limit = 20) {
  if (!userId) throw new Error('User ID is required')

  const { data, error } = await supabase
    .from('recommendation_history')
    .select(`
      id,
      profile_snapshot,
      recommendations,
      created_at,
      course_matches:course_matches (
        id,
        course_id,
        match_category,
        match_score,
        course:course_id (
          id,
          course_name,
          qualification_type,
          institutions:institution_id (
            institution_name
          )
        )
      )
    `)
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(limit)

  if (error) throw error
  return data || []
}

// ============================================================
// HELPER FUNCTIONS
// ============================================================

export function getLearnerApsFromSubjects(subjects) {
  if (!subjects || !subjects.length) return null
  return calculateApsVariants(subjects)
}

export function formatCourseForDisplay(course) {
  return {
    id: course.id,
    institution_name: course.institution_name,
    course_name: course.course_name,
    qualification_type: course.qualification_type,
    faculty: course.faculty,
    department: course.department,
    duration_years: course.duration_years,
    study_mode: course.study_mode,
    minimum_aps: course.minimum_aps,
    province: course.province,
    city: course.campus_id?.city || course.campus_id?.campus_name,
    campuses: course.campuses,
    requirements: course.course_requirements,
    links: course.course_links,
    intakes: course.course_intakes,
    official_website: course.official_website,
    contact_email: course.contact_email,
    contact_number: course.contact_number,
    general_application_url: course.general_application_url,
  }
}

// ============================================================
// DATABASE TABLES REQUIRED
// ============================================================
// The following tables must exist for this API to work:
//
// 1. recommendation_history
//    - id (uuid)
//    - user_id (uuid)
//    - profile_snapshot (jsonb)
//    - recommendations (jsonb)
//    - created_at (timestamptz)
//    - updated_at (timestamptz)
//
// 2. course_matches
//    - id (uuid)
//    - user_id (uuid)
//    - recommendation_id (uuid)
//    - course_id (uuid)
//    - match_category (text)
//    - match_score (integer)
//    - match_details (jsonb)
//    - created_at (timestamptz)
