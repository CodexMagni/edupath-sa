// Builds supabase/seed_courses.sql from the course CSVs in catalogue/courses/.
//
//   npm run db:course-seed
//
// Run the output in Supabase Dashboard > SQL Editor AFTER full_setup.sql. It inserts
// each course as VERIFIED and active (learners see it straight away, no Verification
// queue), with its subject requirements and official links. Safe to run again: a course
// that already exists (same institution, name and qualification) is skipped.
// Requirements are read with the same rules as the admin Bulk import (src/lib/bulkImportApi.js).
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const dir = join(root, 'catalogue', 'courses')

function parseCsv(text) {
  const rows = []
  let row = [], field = '', quoted = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (quoted) {
      if (c === '"') { if (text[i + 1] === '"') { field += '"'; i++ } else quoted = false }
      else field += c
    } else if (c === '"') quoted = true
    else if (c === ',') { row.push(field); field = '' }
    else if (c === '\n') { row.push(field.replace(/\r$/, '')); rows.push(row); row = []; field = '' }
    else field += c
  }
  if (field || row.length) { row.push(field); rows.push(row) }
  const [header, ...body] = rows
  return body.filter(r => r.length > 1).map(r => Object.fromEntries(header.map((k, i) => [k, r[i] ?? ''])))
}

// Same rules as importRequirements() in src/lib/bulkImportApi.js.
function requirements(row) {
  const out = []
  const add = (subject, value) => {
    const m = String(value || '').match(/(\d{1,3})\s*%?/)
    if (m && Number(m[1]) <= 100) out.push({ subject, min: Number(m[1]), alt: null })
  }
  add('Mathematics', row.mathematics_requirement)
  add('Mathematical Literacy', row.mathematics_literacy_requirement)
  add('English', row.english_requirement)
  String(row.other_subject_requirements || '').split(/[,;\n]/).forEach(item => {
    const either = item.match(/^\s*(.+?)\s*:\s*(\d{1,3})\s*%?\s+or\s+(.+?)\s*:\s*(\d{1,3})\s*%?\s*$/i)
    if (either) {
      out.push({ subject: either[1].trim(), min: Number(either[2]), alt: `${either[3].trim()}: ${Number(either[4])}` })
      return
    }
    const m = item.match(/^\s*(.+?)\s*:\s*(\d{1,3})\s*%?\s*$/)
    if (m && Number(m[2]) <= 100) {
      const [subject, ...alts] = m[1].split(/\s+or\s+/i).map(s => s.trim()).filter(Boolean)
      out.push({ subject, min: Number(m[2]), alt: alts.length ? alts.join(', ') : null })
    }
  })
  return out
}

// Short interest tags per category: matching scores the share of tags found in the
// learner's interests, so a few clear words work better than many.
const TAGS = {
  'Business & Commerce': ['business', 'accounting', 'finance'],
  'Engineering & Technology': ['engineering', 'technology'],
  'Computer Science & IT': ['computers', 'technology', 'programming'],
  'Health Sciences': ['health', 'medicine', 'nursing'],
  'Law & Legal Studies': ['law', 'legal'],
  'Humanities': ['arts', 'languages', 'humanities'],
  'Creative Arts': ['arts', 'music', 'creative'],
  'Education': ['teaching', 'education'],
  'Natural Sciences': ['science', 'research'],
  'Agriculture & Environmental Studies': ['agriculture', 'environment'],
  'Social Sciences': ['psychology', 'social'],
  'Tourism & Hospitality': ['tourism', 'hospitality'],
  'Vocational & Technical': ['trades', 'technical'],
}

const q = v => (v === null || v === undefined || v === '') ? 'null' : `'${String(v).replace(/'/g, "''")}'`
const n = v => (v === '' || v === undefined || v === null || !Number.isFinite(Number(v))) ? 'null' : String(Math.trunc(Number(v)))
const arr = list => `array[${list.map(q).join(', ')}]::text[]`

const files = readdirSync(dir).filter(f => f.endsWith('.csv')).sort()
const statements = []
let count = 0
for (const file of files) {
  const rows = parseCsv(readFileSync(join(dir, file), 'utf8'))
  statements.push(`\n-- ---------------- ${file}: ${rows.length} courses ----------------`)
  for (const row of rows) {
    count++
    const where = `i.institution_name = ${q(row.institution_name.trim())}`
    const same = `c.institution_id = i.id and lower(c.course_name) = lower(${q(row.course_name.trim())}) and c.qualification_type = ${q(row.qualification_type)}`
    const reqs = requirements(row)
    const links = [
      row.course_url && ['COURSE_INFORMATION', 'Official course page', row.course_url],
      row.application_url && ['APPLICATION', 'Apply', row.application_url],
      row.prospectus_url && ['PROSPECTUS', 'Prospectus / admission requirements', row.prospectus_url],
    ].filter(Boolean)
    statements.push(`
with inst as (select i.id from public.institutions i where ${where}),
new_course as (
  insert into public.courses (
    institution_id, course_name, qualification_type, faculty, department, course_category,
    description, duration_years, study_mode, minimum_aps, province, is_active,
    verification_status, last_verified_at, field_tags
  )
  select inst.id, ${q(row.course_name.trim())}, ${q(row.qualification_type)}, ${q(row.faculty)}, ${q(row.department)},
    ${q(row.course_category)}, ${q(row.description)}, ${n(row.duration_years)}, ${q(row.study_mode)}, ${n(row.minimum_aps)},
    ${q(row.province)}, true, 'verified', ${row.last_verified_at ? q(row.last_verified_at) : 'now()'},
    ${arr(TAGS[row.course_category] || [])}
  from inst
  where not exists (select 1 from public.courses c, public.institutions i where ${where} and ${same})
  returning id
)${reqs.length ? `,
reqs as (
  insert into public.course_requirements (course_id, subject_name, minimum_percentage, is_compulsory, accepted_alternatives, source_url)
  select new_course.id, r.subject, r.min, true, r.alt, ${q(row.course_url)}
  from new_course, (values ${reqs.map(r => `(${q(r.subject)}, ${r.min}, ${q(r.alt)})`).join(', ')}) as r(subject, min, alt)
  returning 1
)` : ''}
${links.length ? `insert into public.course_links (course_id, link_type, title, url)
select new_course.id, l.link_type, l.title, l.url
from new_course, (values ${links.map(l => `(${q(l[0])}, ${q(l[1])}, ${q(l[2])})`).join(', ')}) as l(link_type, title, url);` : 'select 1 from new_course;'}`)
  }
}

const sql = `-- ============================================================
-- EduPath SA: course catalogue seed (${count} courses, VERIFIED)
-- GENERATED by scripts/build-course-seed.mjs from catalogue/courses/*.csv.
-- Do not edit by hand: change the CSV, then run "npm run db:course-seed".
--
-- Run in Supabase Dashboard > SQL Editor AFTER full_setup.sql.
-- Courses go in as verified and active, so learners see them at once.
-- Runs as one transaction; safe to run again (existing courses are skipped).
-- ============================================================

begin;
${statements.join('\n')}

commit;

-- Summary: courses per institution after this seed.
select i.institution_name, count(*) as courses
from public.courses c join public.institutions i on i.id = c.institution_id
group by i.institution_name order by i.institution_name;
`
writeFileSync(join(root, 'supabase', 'seed_courses.sql'), sql)
console.log(`Wrote supabase/seed_courses.sql (${count} courses from ${files.join(', ')}).`)
