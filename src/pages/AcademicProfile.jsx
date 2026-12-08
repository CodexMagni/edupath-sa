import { useState, useEffect } from 'react'
import { 
  User, Mail, Phone, School, Calendar, MapPin, Briefcase, Target, 
  Award, BookOpen, Upload, Trash2, Edit, CheckCircle, AlertCircle,
  Plus, ChevronDown, ChevronUp
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabase'
import SubjectUploader from '../components/SubjectUploader'
import { calculateApsVariants } from '../lib/aps'
import toast from 'react-hot-toast'
import Spinner from '../components/Spinner'
import { useI18n } from '../context/I18nContext'

const SA_SUBJECTS = [
  'Mathematics', 'Mathematical Literacy', 'Physical Sciences', 'Life Sciences',
  'Geography', 'History', 'Accounting', 'Business Studies', 'Economics',
  'English Home Language', 'English First Additional Language',
  'Afrikaans Home Language', 'Afrikaans First Additional Language',
  'Zulu Home Language', 'Zulu First Additional Language',
  'Sotho Home Language', 'Sotho First Additional Language',
  'Xhosa Home Language', 'Xhosa First Additional Language',
  'Sepedi Home Language', 'Sepedi First Additional Language',
  'Setswana Home Language', 'Setswana First Additional Language',
  'Siswati Home Language', 'Siswati First Additional Language',
  'Tshivenda Home Language', 'Tshivenda First Additional Language',
  'itsonga Home Language', 'itsonga First Additional Language',
  'Ndebele Home Language', 'Ndebele First Additional Language',
  'Computer Applications Technology', 'Information Technology',
  'Engineering Graphics & Design', 'Civil Technology', 'Electrical Technology',
  'Mechanical Technology', 'Consumer Studies', 'Hospitality Studies',
  'Tourism', 'Agricultural Sciences', 'Visual Arts', 'Music', 'Dramatic Arts',
  'Life Orientation'
]

const GRADES = ['Grade 8', 'Grade 9', 'Grade 10', 'Grade 11', 'Grade 12', 'Matric', 'Current Student', 'Graduate']
const PROVINCES = [
  'Eastern Cape', 'Free State', 'Gauteng', 'KwaZulu-Natal',
  'Limpopo', 'Mpumalanga', 'Northern Cape', 'North West', 'Western Cape'
]

const STUDY_YEARS = Array.from({ length: 10 }, (_, i) => new Date().getFullYear() + i)

export default function AcademicProfile() {
  const { tr } = useI18n()
  const { user, profile, updateProfile, fetchProfile } = useAuth()
  
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [subjects, setSubjects] = useState([])
  const [subjectsLoading, setSubjectsLoading] = useState(false)
  
  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    phone: '',
    school_name: '',
    current_grade: '',
    current_level: '',
    province: '',
    intended_study_year: '',
    preferred_provinces: [],
    preferred_institutions: '',
    preferred_qualifications: [],
    preferred_study_modes: [],
    career_interests: '',
    study_fields: '',
    education_level: ''
  })
  
  const [expandedSubject, setExpandedSubject] = useState(null)

  useEffect(() => {
    if (user) {
      loadAcademicProfile()
    }
  }, [user])

  async function loadAcademicProfile() {
    setLoading(true)
    try {
      // Load profile
      if (!profile) {
        await fetchProfile()
      }
      
      // Load subjects
      const { data: subjectsData, error: subjectsError } = await supabase
        .from('student_subjects')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })

      if (subjectsError) throw subjectsError

      // Map subjects to display format
      const mappedSubjects = (subjectsData || []).map(s => ({
        id: s.id,
        subject: s.subject,
        mark: s.mark,
        user_id: s.user_id
      }))

      setSubjects(mappedSubjects)
      
      // Load profile data
      if (profile) {
        setFormData({
          full_name: profile.full_name || '',
          email: user.email || '',
          phone: profile.phone || '',
          school_name: profile.school_name || '',
          current_grade: profile.current_grade || '',
          current_level: profile.current_level || '',
          province: profile.province || '',
          intended_study_year: profile.intended_study_year || '',
          preferred_provinces: profile.preferred_provinces || [],
          preferred_institutions: profile.preferred_institutions || '',
          preferred_qualifications: profile.preferred_qualifications || [],
          preferred_study_modes: profile.preferred_study_modes || [],
          career_interests: profile.career_goals || '',
          study_fields: profile.study_fields || '',
          education_level: profile.education_level || ''
        })
      }
    } catch (error) {
      toast.error('Failed to load academic profile: ' + error.message)
    } finally {
      setLoading(false)
    }
  }

  async function saveProfile(updates) {
    setSaving(true)
    try {
      const { error } = await updateProfile(updates)
      if (error) throw error
      toast.success('Profile updated successfully')
      await loadAcademicProfile()
    } catch (error) {
      toast.error('Failed to save profile: ' + error.message)
    } finally {
      setSaving(false)
    }
  }

  // Subject management functions
  function addSubject() {
    setSubjects(prev => [...prev, { subject: '', mark: '' }])
  }

  function removeSubject(id) {
    if (!confirm('Remove this subject?')) return

    // Try to delete from database
    supabase
      .from('student_subjects')
      .delete()
      .eq('id', id)
      .then(() => {
        setSubjects(prev => prev.filter(s => s.id !== id))
        toast.success('Subject removed')
      })
      .catch(err => {
        // If delete fails, remove locally for now
        setSubjects(prev => prev.filter(s => s.id !== id))
        toast.error('Subject removed locally (database error)')
      })
  }

  function updateSubject(id, field, value) {
    setSubjects(prev => prev.map(s => 
      s.id === id ? { ...s, [field]: value } : s
    ))
  }

  async function saveSubject(subject) {
    if (!subject.subject || !subject.mark) {
      toast.error('Please enter both subject and mark')
      return
    }

    const mark = parseInt(subject.mark, 10)
    if (isNaN(mark) || mark < 0 || mark > 100) {
      toast.error('Mark must be between 0 and 100')
      return
    }

    if (subject.id) {
      // Update existing
      const { error } = await supabase
        .from('student_subjects')
        .update({ subject: subject.subject, mark })
        .eq('id', subject.id)

      if (error) throw error
      toast.success('Subject updated')
    } else {
      // Insert new
      const { error } = await supabase
        .from('student_subjects')
        .insert({
          user_id: user.id,
          subject: subject.subject,
          mark
        })

      if (error) throw error
      toast.success('Subject added')
    }

    await loadAcademicProfile()
  }

  // Handle subject extraction from OCR
  function handleSubjectsExtracted(extracted) {
    // Merge with existing subjects
    setSubjects(current => {
      const result = [...current]
      
      for (const ext of extracted) {
        const idx = result.findIndex(s => s.subject === ext.subject)
        if (idx >= 0) {
          // Update mark if higher or not set
          if (!result[idx].mark || ext.mark > result[idx].mark) {
            result[idx] = { ...result[idx], mark: String(ext.mark) }
          }
        } else {
          result.push({ subject: ext.subject, mark: String(ext.mark) })
        }
      }

      return result.length > 0 ? result : [{ subject: '', mark: '' }]
    })
  }

  // Form field handlers
  const handleInputChange = (field) => (e) => {
    setFormData(prev => ({ ...prev, [field]: e.target.value }))
  }

  const handleMultiSelect = (field, value) => {
    setFormData(prev => {
      const current = prev[field] || []
      const exists = current.includes(value)
      return {
        ...prev,
        [field]: exists 
          ? current.filter(v => v !== value)
          : [...current, value]
      }
    })
  }

  // Save handlers
  const handleSave = async () => {
    const updates = {
      full_name: formData.full_name,
      phone: formData.phone,
      school_name: formData.school_name,
      current_grade: formData.current_grade,
      current_level: formData.current_level,
      province: formData.province,
      intended_study_year: formData.intended_study_year,
      preferred_provinces: formData.preferred_provinces,
      preferred_institutions: formData.preferred_institutions,
      preferred_qualifications: formData.preferred_qualifications,
      preferred_study_modes: formData.preferred_study_modes,
      career_goals: formData.career_interests,
      study_fields: formData.study_fields,
      education_level: formData.education_level
    }

    await saveProfile(updates)
  }

  // APS calculation
  const validSubjects = subjects.filter(s => s.subject && s.mark && !isNaN(parseInt(s.mark)))
  const apsResult = calculateApsVariants(validSubjects)
  
  const strongestSubjects = [...validSubjects]
    .sort((a, b) => parseInt(b.mark) - parseInt(a.mark))
    .slice(0, 3)

  const needsImprovement = [...validSubjects]
    .filter(s => parseInt(s.mark) < 50)
    .sort((a, b) => parseInt(a.mark) - parseInt(b.mark))
    .slice(0, 3)

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Spinner size="lg" />
      </div>
    )
  }

  const initials = formData.full_name?.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase() || '?'

  return (
    <div className="space-y-8 max-w-6xl mx-auto">
      {/* Header */}
      <div className="border-b border-stone-300 pb-8">
        <p className="section-label mb-3">{tr('academic')}</p>
        <h1 className="page-title">{tr('academic_profile')}</h1>
        <p className="page-sub">{tr('manage_your_academic_profile')}</p>
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        {/* Left Column - Personal & Contact Info */}
        <div className="space-y-6">
          {/* Personal Information */}
          <div className="bg-white rounded-xl border border-stone-200 overflow-hidden">
            <div className="p-6 border-b border-stone-200 bg-stone-50">
              <h2 className="font-semibold text-sm uppercase tracking-widest flex items-center gap-2">
                <User size={16} /> Personal Information
              </h2>
            </div>
            
            <div className="p-6 space-y-4">
              <div>
                <label className="label text-xs font-semibold">Full Name</label>
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-ink flex items-center justify-center text-stone-100 text-xl font-semibold rounded-lg">
                    {initials}
                  </div>
                  <input
                    type="text"
                    className="input flex-1"
                    value={formData.full_name}
                    onChange={handleInputChange('full_name')}
                    placeholder="John Doe"
                  />
                </div>
              </div>

              <div>
                <label className="label text-xs font-semibold">Email Address</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" size={18} />
                  <input
                    type="email"
                    className="input pl-10"
                    value={formData.email}
                    disabled
                    placeholder="john@example.com"
                  />
                </div>
              </div>

              <div>
                <label className="label text-xs font-semibold">Phone Number</label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" size={18} />
                  <input
                    type="tel"
                    className="input pl-10"
                    value={formData.phone}
                    onChange={handleInputChange('phone')}
                    placeholder="+27 12 345 6789"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Academic Information */}
          <div className="bg-white rounded-xl border border-stone-200 overflow-hidden">
            <div className="p-6 border-b border-stone-200 bg-stone-50">
              <h2 className="font-semibold text-sm uppercase tracking-widest flex items-center gap-2">
                <School size={16} /> Academic Information
              </h2>
            </div>
            
            <div className="p-6 space-y-4">
              <div>
                <label className="label text-xs font-semibold">School Name</label>
                <input
                  type="text"
                  className="input"
                  value={formData.school_name}
                  onChange={handleInputChange('school_name')}
                  placeholder="e.g., Westering High School"
                />
              </div>

              <div>
                <label className="label text-xs font-semibold">Current Grade</label>
                <select
                  className="input"
                  value={formData.current_grade}
                  onChange={handleInputChange('current_grade')}
                >
                  <option value="">Select...</option>
                  {GRADES.map(g => <option key={g} value={g}>{g}</option>)}
                </select>
              </div>

              <div>
                <label className="label text-xs font-semibold">Current Education Level</label>
                <input
                  type="text"
                  className="input"
                  value={formData.current_level}
                  onChange={handleInputChange('current_level')}
                  placeholder="e.g., Grade 12, Matric, Current Student"
                />
              </div>

              <div>
                <label className="label text-xs font-semibold">Province</label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" size={18} />
                  <select
                    className="input pl-10"
                    value={formData.province}
                    onChange={handleInputChange('province')}
                  >
                    <option value="">Select province...</option>
                    {PROVINCES.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* Study Preferences */}
          <div className="bg-white rounded-xl border border-stone-200 overflow-hidden">
            <div className="p-6 border-b border-stone-200 bg-stone-50">
              <h2 className="font-semibold text-sm uppercase tracking-widest flex items-center gap-2">
                <Target size={16} /> Study Preferences
              </h2>
            </div>
            
            <div className="p-6 space-y-4">
              <div>
                <label className="label text-xs font-semibold">Intended Study Year</label>
                <select
                  className="input"
                  value={formData.intended_study_year}
                  onChange={handleInputChange('intended_study_year')}
                >
                  <option value="">Select year...</option>
                  {STUDY_YEARS.map(y => <option key={y} value={y}>{y}</option>)}
                </select>
              </div>

              <div>
                <label className="label text-xs font-semibold">Preferred Provinces</label>
                <div className="flex flex-wrap gap-2">
                  {PROVINCES.map(p => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => handleMultiSelect('preferred_provinces', p)}
                      className={`px-3 py-1.5 text-xs rounded-full border transition-colors
                        ${formData.preferred_provinces.includes(p)
                          ? 'bg-ink text-white border-ink'
                          : 'bg-white text-stone-600 border-stone-300 hover:border-stone-400'}
                      `}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="label text-xs font-semibold">Preferred Qualifications</label>
                <select
                  className="input"
                  multiple
                  value={formData.preferred_qualifications}
                  onChange={handleInputChange('preferred_qualifications')}
                >
                  <option value="Certificate">Certificate</option>
                  <option value="Diploma">Diploma</option>
                  <option value="Degree (Bachelor)">Degree (Bachelor)</option>
                  <option value="Honours Degree">Honours Degree</option>
                  <option value="Master's Degree">Master's Degree</option>
                </select>
              </div>

              <div>
                <label className="label text-xs font-semibold">Preferred Study Modes</label>
                <div className="flex flex-wrap gap-2">
                  {['Full-time', 'Part-time', 'Distance', 'Blended'].map(mode => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => handleMultiSelect('preferred_study_modes', mode)}
                      className={`px-3 py-1.5 text-xs rounded-full border transition-colors
                        ${formData.preferred_study_modes.includes(mode)
                          ? 'bg-ink text-white border-ink'
                          : 'bg-white text-stone-600 border-stone-300 hover:border-stone-400'}
                      `}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="label text-xs font-semibold">Preferred Institutions</label>
                <input
                  type="text"
                  className="input"
                  value={formData.preferred_institutions}
                  onChange={handleInputChange('preferred_institutions')}
                  placeholder="e.g., University of Cape Town, Stellenbosch University"
                />
              </div>
            </div>
          </div>

          <button
            onClick={handleSave}
            disabled={saving}
            className="btn-primary w-full flex items-center justify-center gap-2 py-3"
          >
            {saving ? (
              <>
                <Spinner size="sm" /> Saving...
              </>
            ) : (
              <>
                <CheckCircle size={18} /> Save Profile
              </>
            )}
          </button>
        </div>

        {/* Right Column - Subjects & APS */}
        <div className="space-y-6">
          {/* Subject Manager */}
          <div className="bg-white rounded-xl border border-stone-200 overflow-hidden">
            <div className="p-6 border-b border-stone-200 bg-stone-50 flex items-center justify-between">
              <h2 className="font-semibold text-sm uppercase tracking-widest flex items-center gap-2">
                <BookOpen size={16} /> My Subjects & Marks
              </h2>
              <span className="text-xs text-stone-500">{subjects.length} subjects</span>
            </div>
            
            <div className="p-6">
              {/* Upload Section */}
              <div className="mb-6">
                <label className="label text-xs font-semibold mb-2 block">Upload Report Card</label>
                <SubjectUploader onSubjectsExtracted={handleSubjectsExtracted} />
                <p className="text-2xs text-stone-400 mt-2 text-center">
                  — or add subjects manually below —
                </p>
              </div>

              {/* Subject List */}
              <div className="space-y-3">
                {subjects.map((subject, idx) => (
                  <div key={subject.id || idx} className="border border-stone-200 rounded-lg p-3 hover:border-stone-300 transition-colors">
                    <div className="flex items-start gap-2">
                      <select
                        className="flex-1 text-sm bg-transparent border-0 p-0 focus:ring-0"
                        value={subject.subject}
                        onChange={(e) => updateSubject(subject.id, 'subject', e.target.value)}
                      >
                        <option value="">Select subject...</option>
                        {SA_SUBJECTS.map(s => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                      
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min="0"
                          max="100"
                          className="w-20 text-center text-sm border border-stone-300 rounded px-2 py-1"
                          placeholder="0-100"
                          value={subject.mark}
                          onChange={(e) => updateSubject(subject.id, 'mark', e.target.value)}
                          onBlur={() => saveSubject(subject)}
                        />
                        <span className="text-xs text-stone-400">%</span>
                        
                        {subject.id && (
                          <button
                            onClick={() => removeSubject(subject.id)}
                            className="p-1.5 text-stone-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                            title="Remove subject"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </div>
                    
                    {expandedSubject === subject.id && (
                      <div className="mt-3 pt-3 border-t border-stone-100 text-xs text-stone-500">
                        <p>Mark saved. APS points will be calculated automatically.</p>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <button
                onClick={addSubject}
                className="w-full mt-3 btn-secondary text-xs py-2 flex items-center justify-center gap-2"
              >
                <Plus size={14} /> Add Another Subject
              </button>
            </div>
          </div>

          {/* APS Calculator */}
          <div className="bg-white rounded-xl border border-stone-200 overflow-hidden">
            <div className="p-6 border-b border-stone-200 bg-stone-50">
              <h2 className="font-semibold text-sm uppercase tracking-widest flex items-center gap-2">
                <Award size={16} /> APS Calculator
              </h2>
            </div>
            
            <div className="p-6">
              {validSubjects.length === 0 ? (
                <div className="text-center py-8">
                  <div className="w-16 h-16 bg-stone-100 rounded-full flex items-center justify-center mx-auto mb-3">
                    <BookOpen size={32} className="text-stone-400" />
                  </div>
                  <p className="text-sm text-stone-500">
                    Add at least 3 subjects to calculate your APS score
                  </p>
                </div>
              ) : (
                <>
                  {/* APS Score Display */}
                  <div className="bg-gradient-to-br from-ink to-stone-800 rounded-xl p-6 text-white mb-6">
                    <p className="text-xs uppercase tracking-widest mb-1 opacity-80">Your Indicative APS</p>
                    <div className="font-serif text-5xl mb-2">{apsResult.variants[2]?.score || 0}</div>
                    <p className="text-xs opacity-70">
                      Best 6 (excl. Life Orientation) + half LO (max 2 pts)
                    </p>
                  </div>

                  {/* APS Breakdown */}
                  <div className="space-y-4 mb-6">
                    <h3 className="text-sm font-semibold text-stone-700">APS Breakdown</h3>
                    
                    {apsResult.variants.map((variant, idx) => (
                      <div key={idx} className="bg-stone-50 rounded-lg p-4">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm font-medium text-stone-700">{variant.label}</span>
                          <span className="font-serif text-xl text-ink">{variant.score}</span>
                        </div>
                        {variant.note && (
                          <p className="text-xs text-stone-500">{variant.note}</p>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Subject Performance */}
                  <div className="space-y-4">
                    <h3 className="text-sm font-semibold text-stone-700">Your Performance</h3>
                    
                    {/* Strongest Subjects */}
                    {strongestSubjects.length > 0 && (
                      <div className="bg-emerald-50 rounded-lg p-4">
                        <h4 className="text-xs font-semibold text-emerald-800 uppercase tracking-widest mb-2 flex items-center gap-2">
                          <CheckCircle size={14} /> Strongest Subjects
                        </h4>
                        <div className="space-y-2">
                          {strongestSubjects.map((subject, idx) => (
                            <div key={idx} className="flex items-center justify-between text-sm">
                              <span className="text-emerald-900">{subject.subject}</span>
                              <span className="font-semibold text-emerald-700">{subject.mark}%</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Needs Improvement */}
                    {needsImprovement.length > 0 && (
                      <div className="bg-amber-50 rounded-lg p-4">
                        <h4 className="text-xs font-semibold text-amber-800 uppercase tracking-widest mb-2 flex items-center gap-2">
                          <AlertCircle size={14} /> Areas for Improvement
                        </h4>
                        <div className="space-y-2">
                          {needsImprovement.map((subject, idx) => (
                            <div key={idx} className="flex items-center justify-between text-sm">
                              <span className="text-amber-900">{subject.subject}</span>
                              <span className="font-semibold text-amber-700">{subject.mark}%</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Study Fields Interest Match */}
                    {formData.study_fields && (
                      <div className="bg-blue-50 rounded-lg p-4">
                        <h4 className="text-xs font-semibold text-blue-800 uppercase tracking-widest mb-2 flex items-center gap-2">
                          <Briefcase size={14} /> Study Fields Interest Match
                        </h4>
                        <p className="text-sm text-blue-900">
                          Your career interests in <strong>{formData.study_fields}</strong> align with courses in related fields. Review APS requirements for your preferred institutions.
                        </p>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
