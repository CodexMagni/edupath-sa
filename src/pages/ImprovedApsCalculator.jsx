import { useState, useEffect } from 'react'
import { Plus, Trash2, Info, GraduationCap, Target, BookOpen, CheckCircle, AlertCircle } from 'lucide-react'
import SubjectUploader from '../components/SubjectUploader'
import { markToAps } from '../lib/aps'
import toast from 'react-hot-toast'
import { useI18n } from '../context/I18nContext'

// Improved South African degree APS requirements with institutional breakdown
const COURSES = [
  // Medicine / Health Sciences
  { 
    field: 'Medicine (MBChB)', 
    minAps: { uct: 34, wits: 34, up: 32, ukzn: 33, nwu: 32, uwc: 33 },
    subjects: ['Mathematics', 'Physical Sciences'],
    unis: ['UCT', 'Wits', 'UP', 'SMU', 'Walter Sisulu'],
    category: 'Health Sciences',
    note: 'Requires high APS. Most universities require 32-34+'
  },
  { 
    field: 'Pharmacy (BPharm)', 
    minAps: { uct: 28, wits: 28, up: 28, ukzn: 28, uwc: 26 },
    subjects: ['Mathematics', 'Physical Sciences', 'Life Sciences'],
    unis: ['UWC', 'NWU', 'UKZN', 'UP'],
    category: 'Health Sciences',
    note: 'Competitive program. Check specific university requirements'
  },
  { 
    field: 'Nursing (BSc)', 
    minAps: { tuet: 22, dut: 20, cput: 20, tut: 18 },
    subjects: ['Mathematics or Maths Lit', 'Life Sciences'],
    unis: ['Multiple public universities and TVETs'],
    category: 'Health Sciences',
    note: 'TVET colleges offer National Diplomas. University programs require higher APS'
  },
  { 
    field: 'Dentistry (BDS)', 
    minAps: { uct: 32, wits: 33, uwc: 31 },
    subjects: ['Mathematics', 'Physical Sciences', 'Life Sciences'],
    unis: ['UCT', 'Wits', 'UWC'],
    category: 'Health Sciences',
    note: 'Extremely competitive. Requires near-perfect marks'
  },
  // Engineering
  { 
    field: 'Civil Engineering (BEng)', 
    minAps: { uct: 30, wits: 30, up: 30, su: 28, ukzn: 28, uj: 28 },
    subjects: ['Mathematics', 'Physical Sciences'],
    unis: ['UCT', 'Wits', 'UP', 'SU', 'UKZN', 'UJ'],
    category: 'Engineering',
    note: 'Mathematics and Physical Sciences are mandatory. Higher APS preferred'
  },
  { 
    field: 'Electrical Engineering (BEng)', 
    minAps: { uct: 30, wits: 30, up: 30, su: 28, uj: 28, ukzn: 28 },
    subjects: ['Mathematics', 'Physical Sciences'],
    unis: ['UCT', 'Wits', 'UP', 'SU', 'UJ', 'UKZN'],
    category: 'Engineering',
    note: 'Strong Maths and Physical Sciences required'
  },
  { 
    field: 'Mechanical Engineering (BEng)', 
    minAps: { uct: 30, wits: 30, up: 30, su: 28, nm: 26, ukzn: 28 },
    subjects: ['Mathematics', 'Physical Sciences'],
    unis: ['UCT', 'Wits', 'UP', 'SU', 'NMU', 'UKZN'],
    category: 'Engineering',
    note: 'Consistently high marks needed. Check specific university'
  },
  { 
    field: 'Chemical Engineering (BEng)', 
    minAps: { uct: 32, up: 30, wits: 30, su: 28 },
    subjects: ['Mathematics', 'Physical Sciences'],
    unis: ['UCT', 'UP', 'Wits', 'SU'],
    category: 'Engineering',
    note: 'One of the most competitive engineering programs'
  },
  // ICT / Computer Science
  { 
    field: 'Computer Science (BSc)', 
    minAps: { uct: 28, wits: 28, up: 28, su: 26, uj: 26, ukzn: 26, nwu: 26, rhodes: 26 },
    subjects: ['Mathematics'],
    unis: ['UCT', 'Wits', 'UP', 'SU', 'UJ', 'UKZN', 'NWU', 'Rhodes'],
    category: 'ICT',
    note: 'Mathematics required. Some unis accept Mathematical Literacy for related fields'
  },
  { 
    field: 'Information Technology (BSc)', 
    minAps: { up: 26, uj: 24, nwu: 24, unisa: 22, tut: 18, vut: 18 },
    subjects: ['Mathematics'],
    unis: ['UP', 'UJ', 'NWU', 'UNISA', 'TUT', 'VUT'],
    category: 'ICT',
    note: 'More flexible APS. TVET colleges offer related diplomas'
  },
  { 
    field: 'Software Engineering (BEng/BSc)', 
    minAps: { uct: 28, su: 26, uj: 26, nwu: 24 },
    subjects: ['Mathematics'],
    unis: ['UCT', 'SU', 'UJ', 'NWU'],
    category: 'ICT',
    note: 'Emerging field. Strong maths background essential'
  },
  { 
    field: 'Data Science (BSc)', 
    minAps: { uct: 28, wits: 28, up: 28, su: 26 },
    subjects: ['Mathematics'],
    unis: ['UCT', 'Wits', 'UP', 'SU'],
    category: 'ICT',
    note: 'Highly competitive. Requires strong analytical skills'
  },
  { 
    field: 'Cybersecurity (Diploma/BSc)', 
    minAps: { cpt: 24, tut: 22, vut: 20, uj: 22 },
    subjects: ['Mathematics or CAT'],
    unis: ['CPUT', 'TUT', 'VUT', 'UJ'],
    category: 'ICT',
    note: 'TVET diplomas available. University degrees require higher APS'
  },
  // Business / Law
  { 
    field: 'BCom (General)', 
    minAps: { uct: 24, wits: 24, up: 24, su: 22, uj: 22, ukzn: 22 },
    subjects: ['Mathematics or Maths Lit'],
    unis: ['Multiple public universities'],
    category: 'Business',
    note: 'Most flexible business degree. Maths preferred'
  },
  { 
    field: 'BCom Accounting', 
    minAps: { uct: 26, wits: 26, up: 26, su: 24, uj: 24, ukzn: 24 },
    subjects: ['Mathematics', 'Accounting'],
    unis: ['UCT', 'Wits', 'UP', 'SU', 'UJ', 'UKZN'],
    category: 'Business',
    note: 'CA pathway requires Mathematics. Accounting recommended'
  },
  { 
    field: 'BCom Finance', 
    minAps: { uct: 26, wits: 26, up: 26, su: 24, uj: 24 },
    subjects: ['Mathematics'],
    unis: ['UCT', 'Wits', 'UP', 'SU', 'UJ'],
    category: 'Business',
    note: 'Mathematics required. Strong performance needed'
  },
  { 
    field: 'Law (LLB)', 
    minAps: { uct: 28, wits: 28, up: 28, su: 26, uwc: 26, ukzn: 26, uj: 26 },
    subjects: ['English Home or FAL'],
    unis: ['UCT', 'Wits', 'UP', 'SU', 'UWC', 'UKZN', 'UJ'],
    category: 'Law',
    note: 'Competitive. High English marks essential'
  },
  // Science
  { 
    field: 'BSc (General)', 
    minAps: { uct: 24, wits: 24, up: 24, su: 22, uj: 22 },
    subjects: ['Mathematics', 'Physical Sciences'],
    unis: ['Multiple public universities'],
    category: 'Natural Sciences',
    note: 'Foundation for many science careers. Maths and Physical Sciences required'
  },
  { 
    field: 'Actuarial Science', 
    minAps: { uct: 34, wits: 33, up: 32, su: 30, unisa: 28 },
    subjects: ['Mathematics'],
    unis: ['UCT', 'Wits', 'UP', 'SU', 'Unisa'],
    category: 'Natural Sciences',
    note: 'Extremely competitive. Requires exceptional maths ability'
  },
  { 
    field: 'Architecture (BArch/BSc)', 
    minAps: { uct: 28, wits: 28, up: 28, ukzn: 26, tut: 22 },
    subjects: ['Mathematics'],
    unis: ['UCT', 'Wits', 'UP', 'UKZN', 'TUT'],
    category: 'Built Environment',
    note: 'Portfolio may be required. Strong maths and English needed'
  },
  // Humanities
  { 
    field: 'BA (General)', 
    minAps: { uct: 20, wits: 20, up: 20, su: 18 },
    subjects: ['English'],
    unis: ['Multiple public universities'],
    category: 'Humanities',
    note: 'Most flexible humanities degree. English required'
  },
  { 
    field: 'BA Education (BEd)', 
    minAps: { uct: 22, wits: 22, up: 22, su: 20 },
    subjects: ['Any 3 NSC subjects'],
    unis: ['Multiple public universities'],
    category: 'Education',
    note: 'Teaching qualifications. Subject combinations matter'
  },
  { 
    field: 'Social Work (BSW)', 
    minAps: { uct: 22, wits: 22, up: 22, su: 20 },
    subjects: ['English'],
    unis: ['Multiple public universities'],
    category: 'Social Sciences',
    note: 'Community-focused degree. Compassion essential'
  },
  { 
    field: 'Psychology (BA/BSc)', 
    minAps: { uct: 24, wits: 24, up: 24, nwu: 22, uj: 22 },
    subjects: ['English'],
    unis: ['UCT', 'Wits', 'UP', 'NWU', 'UJ'],
    category: 'Social Sciences',
    note: 'BSc version requires Mathematics. BA more flexible'
  },
  // TVET / Diplomas
  { 
    field: 'National Diploma: IT', 
    minAps: { tut: 18, cpt: 16, dut: 16, vut: 16, mut: 16 },
    subjects: ['Mathematics or Maths Lit'],
    unis: ['TUT', 'CPUT', 'DUT', 'VUT', 'MUT'],
    category: 'TVET / Diploma',
    note: '3-year TVET diploma. Practical focus. Equivalent to degree in many cases'
  },
  { 
    field: 'National Diploma: Engineering', 
    minAps: { tut: 18, cpt: 16, dut: 16, vut: 16 },
    subjects: ['Mathematics', 'Physical Sciences'],
    unis: ['TUT', 'CPUT', 'DUT', 'VUT'],
    category: 'TVET / Diploma',
    note: 'Practical engineering qualification. High demand'
  },
  { 
    field: 'National Diploma: Business', 
    minAps: { tut: 16, cpt: 16, dut: 16, mut: 16 },
    subjects: ['Any'],
    unis: ['Multiple TVETs'],
    category: 'TVET / Diploma',
    note: 'General business diploma. Many specialization options'
  }
]

const BURSARIES_BY_FIELD = {
  ICT: [
    { name: 'Allan Gray Orbis Foundation', url: 'https://www.allangrayorbis.org/', focus: 'Entrepreneurial students' },
    { name: 'Sasol Bursary (ICT)', url: 'https://www.sasol.com/bursaries', focus: 'ICT & Engineering' },
    { name: 'Investec Bursary', url: 'https://www.investec.com/en_za/bursaries.html', focus: 'ICT, Finance' },
    { name: 'Standard Bank ICT', url: 'https://www.standardbank.co.za/bursaries', focus: 'Computer Science, IT' },
  ],
  Engineering: [
    { name: 'Eskom Bursary', url: 'https://www.eskom.co.za/bursaries', focus: 'Electrical, Civil, Mechanical' },
    { name: 'Sasol Bursary', url: 'https://www.sasol.com/bursaries', focus: 'Engineering & Sciences' },
    { name: 'Anglo American', url: 'https://www.angloamerican.com/careers/bursaries', focus: 'Mining & Engineering' },
    { name: 'Transnet', url: 'https://www.transnet.net/bursaries', focus: 'Engineering, ICT' },
  ],
  'Health Sciences': [
    { name: 'Solidarity Helping Hand', url: 'https://www.solidariteit.co.za/', focus: 'Health Sciences' },
    { name: 'SANC Bursary', url: 'https://www.sanc.co.za', focus: 'Nursing' },
    { name: 'Discovery Foundation', url: 'https://www.discovery.co.za/foundation', focus: 'Medical & Health' },
    { name: 'Netcare Education', url: 'https://www.netcare.co.za/careers/bursaries', focus: 'Nursing, Allied Health' },
  ],
  Business: [
    { name: 'Nedbank Bursary', url: 'https://www.nedbank.co.za/bursaries', focus: 'Finance, Accounting' },
    { name: 'ABSA Bursary', url: 'https://www.absa.africa/bursaries', focus: 'Accounting, Finance' },
    { name: 'PwC Bursary', url: 'https://www.pwc.co.za/careers/bursary.html', focus: 'Accounting, Finance' },
    { name: 'Deloitte Bursary', url: 'https://www2.deloitte.com/za/en/pages/careers/articles/bursary.html', focus: 'Accounting, Actuarial' },
  ],
  Law: [
    { name: 'Legal Aid SA', url: 'https://www.legal-aid.co.za', focus: 'LLB students' },
    { name: 'Webber Wentzel', url: 'https://www.webberwentzel.com/careers/bursaries', focus: 'LLB, BA Law' },
  ],
  'Natural Sciences': [
    { name: 'NRF Bursary', url: 'https://www.nrf.ac.za/bursaries', focus: 'Sciences, Research' },
    { name: 'DSI Bursary', url: 'https://www.dst.gov.za', focus: 'Science, Technology' },
    { name: 'Eskom Bursary', url: 'https://www.eskom.co.za/bursaries', focus: 'Natural Sciences' },
  ],
  Education: [
    { name: 'Funza Lushaka', url: 'https://www.funzalushaka.doe.gov.za/', focus: 'Teaching - work-back' },
  ],
}

export default function ImprovedApsCalculator() {
  const { tr } = useI18n()
  const [subjects, setSubjects] = useState([
    { subject: '', mark: '' },
    { subject: '', mark: '' },
    { subject: '', mark: '' },
  ])
  const [calculated, setCalculated] = useState(false)
  const [selectedCat, setSelectedCat] = useState('all')

  function addSubject() {
    setSubjects(v => [...v, { subject: '', mark: '' }])
  }

  function removeSubject(i) {
    setSubjects(v => v.filter((_, idx) => idx !== i))
  }

  function update(i, key, val) {
    setSubjects(v => v.map((s, idx) => idx === i ? { ...s, [key]: val } : s))
  }

  function handleSubjectsExtracted(extracted) {
    setSubjects(current => {
      const existing = current.filter(s => s.subject && s.mark !== '')
      const result = [...existing]
      
      for (const ext of extracted) {
        const idx = result.findIndex(s => s.subject === ext.subject)
        if (idx >= 0) {
          result[idx] = { subject: ext.subject, mark: String(ext.mark) }
        } else {
          result.push({ subject: ext.subject, mark: String(ext.mark) })
        }
      }

      return result.length > 0 ? result : [{ subject: '', mark: '' }]
    })
    setCalculated(false)
  }

  const valid = subjects.filter(s => s.subject && s.mark !== '')
  const lo = valid.find(s => s.subject === 'Life Orientation')
  const others = valid
    .filter(s => s.subject !== 'Life Orientation')
    .map(s => ({ ...s, pts: markToAps(s.mark) }))
    .sort((a, b) => b.pts - a.pts)

  const top6 = others.slice(0, 6)
  const aps6 = top6.reduce((sum, s) => sum + s.pts, 0)
  const loHalf = lo ? Math.min(2, Math.floor(markToAps(lo.mark) / 2)) : 0
  const aps = aps6 + loHalf

  // Filter courses by APS and category
  const qualified = COURSES.filter(c => {
    // Get minimum APS for this course
    const minAps = Object.values(c.minAps).reduce((min, val) => Math.min(min, val), Infinity)
    return aps >= minAps && (selectedCat === 'all' || c.category === selectedCat)
  })

  const nearMiss = COURSES.filter(c => {
    const minAps = Object.values(c.minAps).reduce((min, val) => Math.min(min, val), Infinity)
    return aps < minAps && aps >= minAps - 3 && (selectedCat === 'all' || c.category === selectedCat)
  })

  const qualifiedCategories = [...new Set(qualified.map(c => c.category))]

  const hasSubjectGap = (course) => {
    if (!course.subjects) return false
    const userSubjects = valid.map(s => s.subject.toLowerCase())
    const required = course.subjects.map(s => s.toLowerCase())
    return required.some(req => !userSubjects.some(us => 
      us.includes(req) || req.includes(us)
    ))
  }

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="border-b border-stone-300 pb-8">
        <p className="section-label mb-3">NSC APS Calculator</p>
        <h1 className="page-title">APS Calculator</h1>
        <p className="page-sub">
          Calculate your Admission Point Score with institutional requirements
        </p>
      </div>

      {/* APS Info */}
      <div className="bg-blue-50 rounded-xl border border-blue-200 p-6">
        <div className="flex items-start gap-4">
          <Info className="flex-shrink-0 text-blue-600 mt-0.5" size={20} />
          <div className="space-y-2">
            <h3 className="font-semibold text-blue-900">Understanding APS Calculation</h3>
            <div className="text-sm text-blue-800 space-y-2">
              <p>
                <strong>How your APS is calculated:</strong> Each subject % is converted to a 1-7 point scale. 
                Your APS = sum of your best 6 subjects (excluding Life Orientation). Life Orientation is 
                counted at half-value (max 2 pts) by most universities.
              </p>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
                <div className="bg-white p-2 rounded border border-blue-100">
                  <strong>0-29%:</strong> 1 point
                </div>
                <div className="bg-white p-2 rounded border border-blue-100">
                  <strong>30-39%:</strong> 2 points
                </div>
                <div className="bg-white p-2 rounded border border-blue-100">
                  <strong>40-49%:</strong> 3 points
                </div>
                <div className="bg-white p-2 rounded border border-blue-100">
                  <strong>50-59%:</strong> 4 points
                </div>
                <div className="bg-white p-2 rounded border border-blue-100">
                  <strong>60-69%:</strong> 5 points
                </div>
                <div className="bg-white p-2 rounded border border-blue-100">
                  <strong>70-79%:</strong> 6 points
                </div>
                <div className="bg-white p-2 rounded border border-blue-100">
                  <strong>80-100%:</strong> 7 points
                </div>
              </div>
              <p className="text-xs text-blue-600 font-medium">
                ⚠️ <strong>Note:</strong> APS requirements vary between institutions. The minimums shown 
                below are indicative. Always check the official institution website for current requirements.
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        {/* Left Column - Input Panel */}
        <div className="lg:col-span-1 space-y-6">
          {/* Subject Input */}
          <div className="bg-white rounded-xl border border-stone-200 overflow-hidden">
            <div className="p-6 border-b border-stone-200 bg-stone-50">
              <h2 className="font-semibold text-sm uppercase tracking-widest flex items-center gap-2">
                <BookOpen size={16} /> Your Subjects & Marks
              </h2>
            </div>
            
            <div className="p-6">
              <SubjectUploader onSubjectsExtracted={handleSubjectsExtracted} />
              <p className="text-2xs text-stone-400 mt-2 text-center">
                — or enter marks manually below —
              </p>

              <div className="mt-6 space-y-2">
                {subjects.map((s, i) => (
                  <div key={i} className="flex gap-2 bg-stone-50 p-2 rounded-lg">
                    <select
                      className="flex-1 text-xs bg-transparent border-0 p-0 focus:ring-0"
                      value={s.subject}
                      onChange={e => update(i, 'subject', e.target.value)}
                    >
                      <option value="">Select subject...</option>
                      {Array.from(new Set(COURSES.flatMap(c => c.subjects || []))).map(sub => (
                        <option key={sub} value={sub}>{sub}</option>
                      ))}
                    </select>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      className="w-20 text-center text-xs border border-stone-300 rounded px-2 py-1"
                      placeholder="%"
                      value={s.mark}
                      onChange={e => update(i, 'mark', e.target.value)}
                    />
                    {subjects.length > 1 && (
                      <button
                        onClick={() => removeSubject(i)}
                        className="text-stone-400 hover:text-red-600 p-1"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                ))}
              </div>

              <div className="mt-3 flex gap-2">
                <button
                  onClick={addSubject}
                  className="flex-1 btn-secondary text-xs py-2 flex items-center justify-center gap-2"
                >
                  <Plus size={14} /> Add subject
                </button>
                <button
                  onClick={() => setCalculated(true)}
                  className="flex-1 btn-primary text-xs py-2"
                >
                  Calculate APS
                </button>
              </div>
            </div>
          </div>

          {/* APS Score Display */}
          {calculated && valid.length >= 3 && (
            <div className="bg-white rounded-xl border border-stone-200 overflow-hidden">
              <div className="bg-gradient-to-br from-ink to-stone-800 px-6 py-6 text-center">
                <p className="text-xs uppercase tracking-widest text-stone-400 mb-1">Your Indicative APS</p>
                <div className="font-serif text-5xl text-white mb-2">{aps}</div>
                <p className="text-xs text-stone-300">
                  Best 6 (excl. LO) + half LO (max 2 pts)
                </p>
              </div>
              <div className="p-4 bg-stone-50 divide-y divide-stone-200">
                {top6.map((s, i) => (
                  <div key={i} className="flex items-center justify-between py-2">
                    <span className="text-sm truncate mr-3">{s.subject}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-stone-500">{s.mark}%</span>
                      <span className="font-semibold text-sm text-ink">{s.pts}</span>
                    </div>
                  </div>
                ))}
                {lo && (
                  <div className="flex items-center justify-between py-2 text-stone-500 text-sm">
                    <span>Life Orientation (½)</span>
                    <span className="font-semibold">+{loHalf}</span>
                  </div>
                )}
              </div>
              <div className="bg-blue-50 px-6 py-4">
                <p className="text-xs text-blue-800">
                  ⚠️ <strong>Indicative Score:</strong> This is your calculated APS. Individual 
                  institutions may calculate differently. Check official requirements.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Right Column - Results */}
        <div className="lg:col-span-2 space-y-6">
          {!calculated && (
            <div className="text-center py-16 bg-white rounded-xl border border-stone-200">
              <p className="text-sm text-stone-500">
                Enter your marks to see which courses you qualify for, including institution-specific 
                requirements and APS breakdowns.
              </p>
            </div>
          )}

          {calculated && valid.length < 3 && (
            <div className="text-center py-10 bg-white rounded-xl border border-stone-200">
              <p className="text-sm text-stone-500">Please add at least 3 subjects to calculate your APS.</p>
            </div>
          )}

          {calculated && valid.length >= 3 && (
            <>
              {/* Category Filter */}
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => setSelectedCat('all')}
                  className={`px-4 py-2 text-xs rounded-full border transition-colors
                    ${selectedCat === 'all' 
                      ? 'bg-ink text-white border-ink' 
                      : 'bg-white text-stone-600 border-stone-300 hover:border-stone-400'}
                  `}
                >
                  All fields
                </button>
                {[...new Set(COURSES.map(c => c.category))].map(cat => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCat(cat)}
                    className={`px-4 py-2 text-xs rounded-full border transition-colors
                      ${selectedCat === cat
                        ? 'bg-ink text-white border-ink'
                        : 'bg-white text-stone-600 border-stone-300 hover:border-stone-400'}
                    `}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              {/* Qualified Courses */}
              <div className="space-y-4">
                <h2 className="font-semibold text-sm uppercase tracking-widest">
                  Courses You Qualify For ({qualified.length})
                </h2>

                {qualified.length === 0 ? (
                  <div className="text-center py-12 bg-white rounded-xl border border-stone-200">
                    <p className="text-sm text-stone-500">
                      No courses in this category match your current APS of {aps}.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {qualified.map((c, i) => {
                      const hasGap = hasSubjectGap(c)
                      const minAps = Object.values(c.minAps).reduce((m, v) => Math.min(m, v), Infinity)
                      const apsDiff = aps - minAps

                      return (
                        <div key={i} className="bg-white rounded-xl border border-stone-200 overflow-hidden hover:shadow-md transition-shadow">
                          <div className="p-6">
                            <div className="flex items-start justify-between">
                              <div className="flex-1">
                                <div className="flex items-center gap-3 mb-2">
                                  <h3 className="font-serif text-xl text-stone-900">{c.field}</h3>
                                  <span className="px-2 py-1 bg-emerald-100 text-emerald-800 text-xs font-semibold rounded-full">
                                    Qualifies
                                  </span>
                                </div>
                                <p className="text-sm text-stone-600 mb-2">{c.note}</p>
                                
                                <div className="flex flex-wrap gap-2 mb-3">
                                  {c.unis.map((u, idx) => (
                                    <span key={idx} className="px-2 py-1 bg-stone-100 text-stone-600 text-xs rounded">
                                      {u}
                                    </span>
                                  ))}
                                </div>

                                {hasGap && (
                                  <div className="bg-amber-50 rounded-lg p-3 mb-3 border border-amber-200">
                                    <div className="flex items-start gap-2">
                                      <AlertCircle className="text-amber-600 flex-shrink-0 mt-0.5" size={16} />
                                      <div className="text-xs text-amber-800">
                                        <strong>Subject Gap:</strong> This course requires {c.subjects?.join(', ')}.
                                        Your current subjects may not meet all requirements.
                                      </div>
                                    </div>
                                  </div>
                                )}

                                {apsDiff >= 0 && apsDiff <= 3 && (
                                  <div className="bg-blue-50 rounded-lg p-3 mb-3 border border-blue-200">
                                    <div className="flex items-start gap-2">
                                      <Info className="text-blue-600 flex-shrink-0 mt-0.5" size={16} />
                                      <div className="text-xs text-blue-800">
                                        <strong>APS Close:</strong> You are {apsDiff} points from the minimum. 
                                        Consider improving marks or applying to institutions with lower requirements.
                                      </div>
                                    </div>
                                  </div>
                                )}
                              </div>

                              <div className="flex-shrink-0 ml-4 text-right">
                                <div className="text-xs text-stone-500 uppercase tracking-widest mb-1">Required APS</div>
                                <div className="font-serif text-2xl text-ink mb-1">
                                  {Object.keys(c.minAps).map((k, i) => (
                                    <span key={i}>{c.minAps[k]}{i < Object.keys(c.minAps).length - 1 ? '/' : ''} </span>
                                  ))}
                                </div>
                                <div className="text-xs text-emerald-600 font-semibold">
                                  {apsDiff >= 0 ? 'Qualifies' : `${Math.abs(apsDiff)} pts short`}
                                </div>
                              </div>
                            </div>

                            {c.subjects && c.subjects.length > 0 && (
                              <div className="mt-4 pt-4 border-t border-stone-100">
                                <div className="text-xs font-semibold text-stone-500 uppercase tracking-widest mb-2">
                                  Requirements
                                </div>
                                <div className="flex flex-wrap gap-2">
                                  {c.subjects.map((sub, idx) => (
                                    <span key={idx} className="px-2 py-1 bg-stone-100 text-stone-600 text-xs rounded">
                                      {sub}: 50% minimum
                                    </span>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>

              {/* Near Misses */}
              {nearMiss.length > 0 && (
                <div className="space-y-4">
                  <h2 className="font-semibold text-sm uppercase tracking-widest">
                    Almost There ({nearMiss.length} courses)
                  </h2>
                  
                  <div className="space-y-3">
                    {nearMiss.map((c, i) => {
                      const minAps = Object.values(c.minAps).reduce((m, v) => Math.min(m, v), Infinity)
                      const short = minAps - aps

                      return (
                        <div key={i} className="bg-white rounded-xl border border-amber-200 overflow-hidden">
                          <div className="p-6 bg-amber-50/50">
                            <div className="flex items-start justify-between">
                              <div>
                                <h3 className="font-semibold text-amber-900">{c.field}</h3>
                                <p className="text-xs text-amber-700 mt-1">{c.note}</p>
                                <div className="mt-2">
                                  {c.unis.map((u, idx) => (
                                    <span key={idx} className="inline-block px-2 py-0.5 bg-white border border-amber-200 text-amber-800 text-xs rounded mr-1">
                                      {u}
                                    </span>
                                  ))}
                                </div>
                              </div>
                              <div className="text-right">
                                <div className="text-xs text-amber-600 uppercase tracking-widest mb-1">You need</div>
                                <div className="font-serif text-2xl text-amber-700">{minAps}</div>
                                <div className="text-sm font-semibold text-amber-600 mt-1">
                                  {short} point{short > 1 ? 's' : ''} short
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* Bursaries */}
              {qualifiedCategories.length > 0 && (
                <div className="space-y-6">
                  <h2 className="font-semibold text-sm uppercase tracking-widest">
                    Bursaries in Your Fields
                  </h2>
                  
                  <div className="grid gap-4">
                    {qualifiedCategories.filter(cat => BURSARIES_BY_FIELD[cat]).map(cat => (
                      <div key={cat} className="bg-white rounded-xl border border-stone-200 overflow-hidden">
                        <div className="p-4 border-b border-stone-200 bg-stone-50">
                          <h3 className="font-semibold text-stone-900">{cat}</h3>
                        </div>
                        <div className="divide-y divide-stone-200">
                          {BURSARIES_BY_FIELD[cat].map((b, idx) => (
                            <div key={idx} className="p-4 flex items-center justify-between hover:bg-stone-50">
                              <div>
                                <div className="font-medium text-sm">{b.name}</div>
                                <div className="text-xs text-stone-500 mt-1">{b.focus}</div>
                              </div>
                              <a
                                href={b.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-3 py-1.5 bg-ink text-white text-xs rounded-lg hover:bg-stone-800 transition-colors"
                              >
                                Apply
                              </a>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Study Pathways CTA */}
              <div className="bg-gradient-to-r from-ink to-stone-800 rounded-xl p-6 text-white">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-serif text-xl mb-2">Get Detailed Course Recommendations</h3>
                    <p className="text-stone-300 text-sm mb-4">
                      Use the AI Pathway Advisor to get personalized recommendations based on your 
                      APS, interests, and career goals.
                    </p>
                    <p className="text-xs text-stone-400">
                      Includes institution-specific requirements, admission chances, and next steps.
                    </p>
                  </div>
                  <div className="hidden sm:block">
                    <GraduationCap size={48} className="opacity-20" />
                  </div>
                </div>
                <div className="mt-6 pt-6 border-t border-stone-600">
                  <a
                    href="/pathway"
                    className="inline-flex items-center gap-2 bg-white text-ink px-6 py-2.5 rounded-lg font-medium hover:bg-stone-100 transition-colors"
                  >
                    <Target size={18} /> Open AI Pathway Advisor
                  </a>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
