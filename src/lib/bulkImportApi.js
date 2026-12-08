// src/lib/bulkImportApi.js
import { supabase } from './supabase'

async function getUserId() {
  const { data: { user }, error } = await supabase.auth.getUser()
  if (error) throw error
  if (!user) throw new Error('Not authenticated')
  return user.id
}

// ============================================================
// BULK IMPORT HISTORY API
// ============================================================

export async function getBulkImports(params = {}) {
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
    .from('bulk_imports')
    .select(`
      id,
      file_name,
      file_type,
      total_records,
      successful,
      failed,
      status,
      started_at,
      completed_at,
      created_at
    `)
    .order('created_at', { ascending: false })

  if (params.status) {
    query = query.eq('status', params.status)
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
    limit: params.limit || data.length
  }
}

export async function getBulkImportById(id) {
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
    .from('bulk_imports')
    .select('*')
    .eq('id', id)
    .maybeSingle()

  if (error) throw error
  return data
}

// ============================================================
// TEMPLATE DOWNLOAD
// ============================================================

export function getImportTemplate() {
  const template = [
    {
      institution_name: 'Institution Name',
      institution_type: 'Public University|Private University|Public TVET College|Private College|Private Higher Education Institution|Other recognised education provider',
      official_website: 'https://example.ac.za',
      province: 'Gauteng|Western Cape|KwaZulu-Natal|Eastern Cape|Free State|Mpumalanga|Limpopo|North West|Northern Cape',
      city: 'City Name',
      campus_name: 'Campus Name',
      course_name: 'Course Name',
      qualification_type: 'Certificate|Diploma|Degree (Bachelor)|Honours Degree|Master\'s Degree|Doctoral Degree|Short Course|Micro-credential',
      faculty: 'Faculty Name',
      department: 'Department Name',
      course_category: 'Humanities|Social Sciences|Business & Commerce|Engineering & Technology|Computer Science & IT|Health Sciences|Natural Sciences|Education|Law & Legal Studies|Creative Arts|Agriculture & Environmental Studies|Tourism & Hospitality|Vocational & Technical',
      description: 'Course description',
      duration_years: 3,
      study_mode: 'Full-time|Part-time|Distance|Blended',
      minimum_aps: 28,
      mathematics_requirement: '50%',
      mathematics_literacy_requirement: '',
      english_requirement: '50%',
      other_subject_requirements: 'Physical Sciences: 50%',
      course_url: 'https://example.ac.za/course',
      application_url: 'https://example.ac.za/application',
      prospectus_url: 'https://example.ac.za/prospectus',
      academic_year: 2025,
      application_opening_date: '2024-09-01',
      application_closing_date: '2024-11-30',
      application_status: 'open|closing_soon|closed|pending',
      verification_status: 'unverified|verified|under_review|rejected',
      last_verified_at: ''
    }
  ]
  
  return template
}

export function getCSVTemplate() {
  const template = [
    'institution_name,institution_type,official_website,province,city,campus_name,course_name,qualification_type,faculty,department,course_category,description,duration_years,study_mode,minimum_aps,mathematics_requirement,mathematics_literacy_requirement,english_requirement,other_subject_requirements,course_url,application_url,prospectus_url,academic_year,application_opening_date,application_closing_date,application_status,verification_status,last_verified_at',
    'University of Example,Public University,https://example.ac.za,Gauteng,Johannesburg,Main Campus,Bachelor of Commerce,Degree (Bachelor),Faculty of Commerce,Department of Accounting,Business & Commerce,A general commerce degree,3,Full-time,28,50%,50%,50%,Physical Sciences: 50%,https://example.ac.za/course,https://example.ac.za/application,https://example.ac.za/prospectus,2025,2024-09-01,2024-11-30,open,unverified,'
  ]
  
  return template.join('\n')
}

// ============================================================
// IMPORT VALIDATION
// ============================================================

const VALID_INSTITUTION_TYPES = [
  'Public University',
  'Private University',
  'Public TVET College',
  'Private College',
  'Private Higher Education Institution',
  'Other recognised education provider',
]

// Older templates used "Other"; the database only accepts the full label.
const INSTITUTION_TYPE_ALIASES = { Other: 'Other recognised education provider' }

const VALID_QUALIFICATION_TYPES = [
  'Certificate',
  'Diploma',
  'Degree (Bachelor)',
  'Honours Degree',
  'Master\'s Degree',
  'Doctoral Degree',
  'Short Course',
  'Micro-credential'
]

const VALID_STUDY_MODES = ['Full-time', 'Part-time', 'Distance', 'Blended']

const VALID_APPLICATION_STATUSES = ['open', 'closing_soon', 'closed', 'pending']

const VALID_VERIFICATION_STATUSES = ['unverified', 'verified', 'under_review', 'rejected']

const VALID_PROVINCES = [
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

const VALID_CATEGORIES = [
  'Humanities',
  'Social Sciences',
  'Business & Commerce',
  'Engineering & Technology',
  'Computer Science & IT',
  'Health Sciences',
  'Natural Sciences',
  'Education',
  'Law & Legal Studies',
  'Creative Arts',
  'Agriculture & Environmental Studies',
  'Tourism & Hospitality',
  'Vocational & Technical'
]

export function validateImportData(data) {
  const errors = []
  const warnings = []
  const validatedRows = []

  data.forEach((row, index) => {
    const rowErrors = []
    const rowWarnings = []
    const typeAlias = INSTITUTION_TYPE_ALIASES[row.institution_type?.trim()]
    if (typeAlias) row.institution_type = typeAlias
    
    // Check required fields
    if (!row.institution_name?.trim()) {
      rowErrors.push(`Row ${index + 2}: Missing institution name`)
    }
    
    if (!row.course_name?.trim()) {
      rowErrors.push(`Row ${index + 2}: Missing course name`)
    }

    // Validate institution type
    if (!row.institution_type?.trim()) {
      rowErrors.push(`Row ${index + 2}: Missing institution type`)
    } else if (!VALID_INSTITUTION_TYPES.includes(row.institution_type)) {
      rowErrors.push(`Row ${index + 2}: Invalid institution type '${row.institution_type}'`)
    }

    // Validate qualification type
    if (!row.qualification_type?.trim()) {
      rowErrors.push(`Row ${index + 2}: Missing qualification type`)
    } else if (!VALID_QUALIFICATION_TYPES.includes(row.qualification_type)) {
      rowErrors.push(`Row ${index + 2}: Invalid qualification type '${row.qualification_type}'`)
    }

    // Validate study mode
    if (row.study_mode && !VALID_STUDY_MODES.includes(row.study_mode)) {
      rowErrors.push(`Row ${index + 2}: Invalid study mode '${row.study_mode}'`)
    }

    // Validate APS value
    if (row.minimum_aps !== undefined && row.minimum_aps !== '') {
      const aps = parseInt(row.minimum_aps, 10)
      if (isNaN(aps) || aps < 0 || aps > 60) {
        rowErrors.push(`Row ${index + 2}: Invalid APS value '${row.minimum_aps}' (must be 0-60, on the institution's own APS scale)`)
      }
    }

    // Checked independently of APS (previously skipped when a row had no APS).
    if (row.academic_year !== undefined && row.academic_year !== '') {
      const year = parseInt(row.academic_year, 10)
      if (!Number.isInteger(year) || year < 2024 || year > 2040) {
        rowErrors.push(`Row ${index + 2}: Intake year must be from 2024 through 2040`)
      }
    }

    if (row.duration_years !== undefined && row.duration_years !== '') {
      const duration = Number(row.duration_years)
      if (!Number.isInteger(duration) || duration < 1 || duration > 10) {
        rowErrors.push(`Row ${index + 2}: Duration must be a whole number from 1 through 10`)
      }
    }

    // Validate percentages
    const percentageFields = ['mathematics_requirement', 'mathematics_literacy_requirement', 'english_requirement']
    percentageFields.forEach(field => {
      if (row[field] && row[field] !== '') {
        const match = row[field].match(/(\d+)/)
        if (match) {
          const percent = parseInt(match[1], 10)
          if (percent < 0 || percent > 100) {
            rowErrors.push(`Row ${index + 2}: Invalid percentage '${row[field]}' (must be 0-100)`)
          }
        }
      }
    })

    // Validate URLs (basic check)
    const urlFields = ['official_website', 'course_url', 'application_url', 'prospectus_url']
    urlFields.forEach(field => {
      if (row[field] && row[field] !== '') {
        try {
          const parsed = new URL(row[field])
          if (!['http:', 'https:'].includes(parsed.protocol)) {
            rowErrors.push(`Row ${index + 2}: '${field}' must use an http or https URL`)
          }
        } catch {
          rowErrors.push(`Row ${index + 2}: '${field}' is not a valid URL`)
        }
      }
    })

    // Validate province
    if (row.province && !VALID_PROVINCES.includes(row.province)) {
      rowWarnings.push(`Row ${index + 2}: Unknown province '${row.province}'`)
    }

    // Validate category
    if (row.course_category && !VALID_CATEGORIES.includes(row.course_category)) {
      rowErrors.push(`Row ${index + 2}: Unknown course category '${row.course_category}'`)
    }

    // Validate application status
    if (row.application_status && !VALID_APPLICATION_STATUSES.includes(row.application_status)) {
      rowErrors.push(`Row ${index + 2}: Invalid application status '${row.application_status}'`)
    }

    // Validate verification status
    if (row.verification_status && !VALID_VERIFICATION_STATUSES.includes(row.verification_status)) {
      rowErrors.push(`Row ${index + 2}: Invalid verification status '${row.verification_status}'`)
    }

    // Validate dates
    const dateFields = ['application_opening_date', 'application_closing_date', 'last_verified_at']
    dateFields.forEach(field => {
      if (row[field] && row[field] !== '') {
        const date = new Date(row[field])
        if (isNaN(date.getTime())) {
          rowErrors.push(`Row ${index + 2}: Invalid date '${row[field]}'`)
        }
      }
    })

    if (rowErrors.length === 0 && rowWarnings.length === 0) {
      validatedRows.push({ ...row, rowNumber: index + 2, isValid: true, hasErrors: false })
    } else if (rowErrors.length === 0) {
      validatedRows.push({ ...row, rowNumber: index + 2, isValid: true, hasErrors: false, warnings: rowWarnings })
    } else {
      errors.push(...rowErrors)
      validatedRows.push({ ...row, rowNumber: index + 2, isValid: false, hasErrors: true, errors: rowErrors, warnings: rowWarnings })
    }
  })

  return { validatedRows, errors, warnings }
}

// ============================================================
// DUPLICATE DETECTION
// ============================================================

export async function checkDuplicates(data) {
  const duplicates = []

  const institutionNames = [...new Set(data.map(row => row.institution_name?.trim()).filter(Boolean))]
  const courseNames = [...new Set(data.map(row => row.course_name?.trim()).filter(Boolean))]
  const existingInstitutions = []
  for (let index = 0; index < institutionNames.length; index += 100) {
    const { data: rows, error } = await supabase
      .from('institutions')
      .select('id, institution_name, institution_type')
      .in('institution_name', institutionNames.slice(index, index + 100))
    if (error) throw error
    existingInstitutions.push(...rows)
  }

  const institutionMap = new Map()
  existingInstitutions.forEach(inst => {
    const key = inst.institution_name.toLowerCase().trim()
    if (!institutionMap.has(key)) {
      institutionMap.set(key, [])
    }
    institutionMap.get(key).push(inst)
  })

  const institutionIds = [...new Set(existingInstitutions.map(inst => inst.id))]
  const existingCourses = []
  for (let institutionIndex = 0; institutionIndex < institutionIds.length; institutionIndex += 100) {
    for (let nameIndex = 0; nameIndex < courseNames.length; nameIndex += 100) {
      const { data: rows, error } = await supabase
        .from('courses')
        .select('id, institution_id, course_name, qualification_type')
        .in('institution_id', institutionIds.slice(institutionIndex, institutionIndex + 100))
        .in('course_name', courseNames.slice(nameIndex, nameIndex + 100))
      if (error) throw error
      existingCourses.push(...rows)
    }
  }

  const courseMap = new Map()
  existingCourses.forEach(course => {
    const key = `${course.institution_id}-${course.course_name.toLowerCase()}-${course.qualification_type.toLowerCase()}`
    if (!courseMap.has(key)) {
      courseMap.set(key, [])
    }
    courseMap.get(key).push(course)
  })

  // Check for duplicates in the data
  const institutionsToCreate = []
  const institutionsToUpdate = []
  const coursesToCreate = []
  const coursesToUpdate = []

  data.forEach((row, index) => {
    const institutionKey = row.institution_name?.toLowerCase().trim()

    // Institution check
    if (institutionKey && institutionMap.has(institutionKey)) {
      const existing = institutionMap.get(institutionKey)
      const exactMatch = existing.find(inst => inst.institution_name.toLowerCase() === row.institution_name.toLowerCase())

      if (exactMatch) {
        row.existing_institution_id = exactMatch.id
        row.institution_duplicate = true
      } else {
        row.institution_duplicate = true
        row.existing_institution_id = existing[0].id
      }
    } else if (institutionKey) {
      row.existing_institution_id = `new:${institutionKey}`
      institutionMap.set(institutionKey, [{ id: row.existing_institution_id, institution_name: row.institution_name }])
    }

    // Course check
    const courseKey = `${row.existing_institution_id}-${row.course_name?.toLowerCase().trim()}-${row.qualification_type?.toLowerCase().trim()}`
    if (courseMap.has(courseKey)) {
      const existing = courseMap.get(courseKey)
      row.existing_course_id = Array.isArray(existing) ? existing[0]?.id : existing
      row.course_duplicate = true
    } else {
      courseMap.set(courseKey, [{ id: `new:${courseKey}` }])
    }

    if (row.institution_duplicate || row.course_duplicate) {
      duplicates.push(row)
    }

    if (!row.institution_duplicate) {
      institutionsToCreate.push(row)
    } else if (row.update_institution) {
      institutionsToUpdate.push(row)
    }

    if (!row.course_duplicate) {
      coursesToCreate.push(row)
    } else if (row.update_course) {
      coursesToUpdate.push(row)
    }
  })

  return {
    institutionsToCreate,
    institutionsToUpdate,
    coursesToCreate,
    coursesToUpdate,
    duplicates
  }
}

// ============================================================
// IMPORT PROCESSING
// ============================================================

async function insertInBatches(table, rows, columns) {
  const inserted = []
  for (let index = 0; index < rows.length; index += 100) {
    const { data, error } = await supabase
      .from(table)
      .insert(rows.slice(index, index + 100))
      .select(columns)
    if (error) throw error
    inserted.push(...data)
  }
  return inserted
}

function importRequirements(row) {
  const requirements = []
  const addRequirement = (subject, value) => {
    const match = String(value || '').match(/(\d{1,3})\s*%?/)
    if (match && Number(match[1]) <= 100) {
      requirements.push({
        subject_name: subject,
        minimum_percentage: Number(match[1]),
        is_compulsory: true,
      })
    }
  }

  addRequirement('Mathematics', row.mathematics_requirement)
  addRequirement('Mathematical Literacy', row.mathematics_literacy_requirement)
  addRequirement('English', row.english_requirement)
  String(row.other_subject_requirements || '').split(/[,;\n]/).forEach(item => {
    // "Mathematics: 40% or Mathematical Literacy: 60%": either subject meets it, each at its own minimum.
    const either = item.match(/^\s*(.+?)\s*:\s*(\d{1,3})\s*%?\s+or\s+(.+?)\s*:\s*(\d{1,3})\s*%?\s*$/i)
    if (either && Number(either[2]) <= 100 && Number(either[4]) <= 100) {
      requirements.push({
        subject_name: either[1].trim(),
        minimum_percentage: Number(either[2]),
        is_compulsory: true,
        accepted_alternatives: `${either[3].trim()}: ${Number(either[4])}`,
      })
      return
    }
    const match = item.match(/^\s*(.+?)\s*:\s*(\d{1,3})\s*%?\s*$/)
    if (match && Number(match[2]) <= 100) {
      // "Life Sciences or Physical Sciences: 60%": the first subject is the requirement,
      // the others are accepted alternatives (any one of them meets it).
      const [subject, ...alternatives] = match[1].split(/\s+or\s+/i).map(name => name.trim()).filter(Boolean)
      requirements.push({
        subject_name: subject,
        minimum_percentage: Number(match[2]),
        is_compulsory: true,
        ...(alternatives.length ? { accepted_alternatives: alternatives.join(', ') } : {}),
      })
    }
  })
  return requirements
}

export async function processBulkImport(data, fileName = 'Bulk Import') {
  if (!Array.isArray(data) || data.length === 0) {
    throw new Error('The import does not contain any course rows.')
  }
  if (data.length > 5000) {
    throw new Error('Import files may contain no more than 5,000 course rows.')
  }

  const userId = await getUserId()
  
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', userId)
    .maybeSingle()

  if (!['admin', 'system_admin'].includes(profile?.role)) {
    throw new Error('Unauthorized: Admin access required')
  }

  const duplicateReport = await checkDuplicates(data)
  const extension = fileName.split('.').pop()?.toLowerCase()
  const { data: importRecord, error: importError } = await supabase
    .from('bulk_imports')
    .insert({
      imported_by: userId,
      file_name: fileName.slice(0, 255),
      file_type: extension === 'xlsx' || extension === 'xls' ? 'xlsx' : extension === 'json' ? 'json' : 'csv',
      total_records: data.length,
      status: 'processing'
    })
    .select()
    .single()

  if (importError) throw importError
  const importId = importRecord.id

  try {
    const failedRows = []
    let successful = 0
    let failed = 0
    let skipped = 0
    let duplicates = duplicateReport.duplicates.length
    const institutionMap = new Map()
    const updatedInstitutions = new Set()

    duplicateReport.duplicates.forEach(row => {
      if (row.existing_institution_id && !String(row.existing_institution_id).startsWith('new:')) {
        institutionMap.set(row.institution_name.toLowerCase().trim(), row.existing_institution_id)
      }
    })
    for (const row of duplicateReport.institutionsToUpdate) {
      const institutionId = row.existing_institution_id
      if (!institutionId || updatedInstitutions.has(institutionId)) continue
      const { error } = await supabase
        .from('institutions')
        .update({
          institution_type: row.institution_type,
          official_website: row.official_website || null,
          general_application_url: row.application_url || null,
          province: row.province || null,
          city: row.city || null,
          verification_status: 'unverified',
          is_active: false,
        })
        .eq('id', institutionId)
      if (error) throw error
      updatedInstitutions.add(institutionId)
    }

    const newInstitutionRows = new Map()
    duplicateReport.institutionsToCreate.forEach(row => {
      const key = row.institution_name.toLowerCase().trim()
      if (!newInstitutionRows.has(key)) newInstitutionRows.set(key, row)
    })
    const institutionRows = [...newInstitutionRows.values()].map(row => ({
      institution_name: row.institution_name.trim(),
      institution_type: row.institution_type,
      official_website: row.official_website || null,
      general_application_url: row.application_url || null,
      province: row.province || null,
      city: row.city || null,
      description: row.description || null,
      verification_status: 'unverified',
      is_active: false,
    }))
    const insertedInstitutions = await insertInBatches(
      'institutions',
      institutionRows,
      'id, institution_name',
    )
    insertedInstitutions.forEach(row => institutionMap.set(row.institution_name.toLowerCase().trim(), row.id))

    const institutionIds = [...new Set(data
      .map(row => institutionMap.get(row.institution_name.toLowerCase().trim()))
      .filter(Boolean))]
    const campusNames = [...new Set(data.map(row => row.campus_name?.trim()).filter(Boolean))]
    const existingCampuses = []
    for (let index = 0; index < institutionIds.length; index += 100) {
      for (let nameIndex = 0; nameIndex < campusNames.length; nameIndex += 100) {
        const { data: rows, error } = await supabase
          .from('campuses')
          .select('id, institution_id, campus_name')
          .in('institution_id', institutionIds.slice(index, index + 100))
          .in('campus_name', campusNames.slice(nameIndex, nameIndex + 100))
        if (error) throw error
        existingCampuses.push(...rows)
      }
    }

    const campusMap = new Map(existingCampuses.map(row =>
      [`${row.institution_id}-${row.campus_name.toLowerCase().trim()}`, row.id]
    ))
    const campusRows = new Map()
    data.forEach(row => {
      const institutionId = institutionMap.get(row.institution_name.toLowerCase().trim())
      const name = row.campus_name?.trim()
      if (!institutionId || !name) return
      const key = `${institutionId}-${name.toLowerCase()}`
      if (!campusMap.has(key) && !campusRows.has(key)) {
        campusRows.set(key, {
          institution_id: institutionId,
          campus_name: name,
          province: row.province || null,
          city: row.city || null,
          is_active: true,
        })
      }
    })
    const insertedCampuses = await insertInBatches('campuses', [...campusRows.values()], 'id, institution_id, campus_name')
    insertedCampuses.forEach(row =>
      campusMap.set(`${row.institution_id}-${row.campus_name.toLowerCase().trim()}`, row.id)
    )

    const rowsForCourses = []
    const seenCourseKeys = new Set()
    const courseIdsByRow = new Map()
    for (const row of data) {
      const key = `${row.institution_name.toLowerCase().trim()}-${row.course_name.toLowerCase().trim()}-${row.qualification_type.toLowerCase().trim()}`
      if (row.course_duplicate) {
        const actualId = row.existing_course_id && !String(row.existing_course_id).startsWith('new:')
          ? row.existing_course_id
          : null
        if (row.update_course && actualId) {
          const { error } = await supabase
            .from('courses')
            .update({
              faculty: row.faculty || null,
              department: row.department || null,
              course_category: row.course_category || null,
              description: row.description || null,
              duration_years: row.duration_years ? Number(row.duration_years) : null,
              study_mode: row.study_mode || null,
              minimum_aps: row.minimum_aps ? Number(row.minimum_aps) : null,
              province: row.province || null,
              is_active: false,
              verification_status: 'unverified',
            })
            .eq('id', actualId)
          if (error) throw error
          courseIdsByRow.set(row, actualId)
          successful += 1
        } else {
          skipped += 1
        }
        continue
      }
      if (seenCourseKeys.has(key)) {
        skipped += 1
        duplicates += 1
        continue
      }
      seenCourseKeys.add(key)
      const institutionId = institutionMap.get(row.institution_name.toLowerCase().trim())
      if (!institutionId) {
        failed += 1
        failedRows.push({ course_name: row.course_name, error: 'Institution could not be resolved.' })
        continue
      }
      rowsForCourses.push({
        key,
        row,
        record: {
          institution_id: institutionId,
          campus_id: campusMap.get(`${institutionId}-${row.campus_name?.toLowerCase().trim()}`) || null,
          course_name: row.course_name.trim(),
          qualification_type: row.qualification_type,
          faculty: row.faculty || null,
          department: row.department || null,
          course_category: row.course_category || null,
          description: row.description || null,
          duration_years: row.duration_years ? Number(row.duration_years) : null,
          study_mode: row.study_mode || null,
          minimum_aps: row.minimum_aps ? Number(row.minimum_aps) : null,
          province: row.province || null,
          verification_status: 'unverified',
          is_active: false,
        },
      })
    }

    const insertedCourses = await insertInBatches(
      'courses',
      rowsForCourses.map(item => item.record),
      'id, institution_id, course_name, qualification_type',
    )
    const courseMap = new Map()
    const rowsByCourseKey = new Map(rowsForCourses.map(item => [
      `${item.record.institution_id}-${item.record.course_name.toLowerCase()}-${item.record.qualification_type.toLowerCase()}`,
      item,
    ]))
    insertedCourses.forEach(course => {
      const key = `${course.institution_id}-${course.course_name.toLowerCase()}-${course.qualification_type.toLowerCase()}`
      const item = rowsByCourseKey.get(key)
      if (!item) return
      courseIdsByRow.set(item.row, course.id)
      courseMap.set(item.key, course.id)
      successful += 1
    })

    const requirementRows = []
    const linkRows = []
    const intakeRows = []
    data.forEach(row => {
      const courseId = courseIdsByRow.get(row)
      if (!courseId || row.course_duplicate) return
      importRequirements(row).forEach(requirement => requirementRows.push({
        course_id: courseId,
        ...requirement,
        source_url: row.course_url || null,
      }))
      if (row.course_url) linkRows.push({
        course_id: courseId,
        link_type: 'COURSE_INFORMATION',
        title: 'Official course information',
        url: row.course_url,
      })
      if (row.application_url) linkRows.push({
        course_id: courseId,
        link_type: 'APPLICATION',
        title: 'Official application portal',
        url: row.application_url,
      })
      if (row.prospectus_url) linkRows.push({
        course_id: courseId,
        link_type: 'PROSPECTUS',
        title: 'Official prospectus',
        url: row.prospectus_url,
      })
      if (row.academic_year) intakeRows.push({
        course_id: courseId,
        academic_year: Number(row.academic_year),
        opening_date: row.application_opening_date || null,
        closing_date: row.application_closing_date || null,
        application_status: row.application_status || 'pending',
      })
    })

    try {
      await insertInBatches('course_requirements', requirementRows, 'id')
      await insertInBatches('course_links', linkRows, 'id')
      await insertInBatches('course_intakes', intakeRows, 'id')
    } catch (error) {
      failed += 1
      failedRows.push({ error: `Some course details could not be saved: ${error.message}` })
    }

    const { error: updateError } = await supabase
      .from('bulk_imports')
      .update({
        successful,
        failed,
        failed_records: failedRows,
        status: failed ? 'failed' : 'completed',
        completed_at: new Date().toISOString(),
      })
      .eq('id', importId)
    if (updateError) throw updateError

    return { importId, total: data.length, successful, failed, skipped, duplicates }
  } catch (error) {
    const { error: updateError } = await supabase
      .from('bulk_imports')
      .update({
        failed: data.length,
        failed_records: [{ error: error.message }],
        status: 'failed',
        completed_at: new Date().toISOString(),
      })
      .eq('id', importId)
    if (updateError) console.error('Could not update the bulk import failure record:', updateError.message)
    throw error
  }
}

// ============================================================
// IMPORT REPORT
// ============================================================

export async function getImportReport(importId) {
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
    .from('bulk_imports')
    .select('*')
    .eq('id', importId)
    .maybeSingle()

  if (error) throw error
  return data
}

// ============================================================
// FAILED ROWS EXPORT
// ============================================================

export function exportFailedRows(failedRows) {
  const headers = [
    'row_number',
    'institution_name',
    'course_name',
    'errors',
    'warnings'
  ]

  const csv = [
    headers.join(','),
    ...failedRows.map(row => {
      const values = [
        row.rowNumber,
        `"${row.institution_name || ''}"`,
        `"${row.course_name || ''}"`,
        `"${(row.errors || []).join('; ') || 'N/A'}"`,
        `"${(row.warnings || []).join('; ') || 'N/A'}"`
      ]
      return values.join(',')
    })
  ].join('\n')

  return csv
}
