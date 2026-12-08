import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import {
  Building2, MapPin, Globe, Mail, Phone, BookOpen, ChevronRight,
  Award, CheckCircle, AlertCircle, Clock, Users, GraduationCap
} from 'lucide-react'
import { getInstitutionById, getInstitutionCourses } from '../lib/courseCatalogApi'
import toast from 'react-hot-toast'
import Spinner from '../components/Spinner'
import { useI18n } from '../context/I18nContext'

export default function InstitutionDetails() {
  const { id } = useParams()
  const { tr } = useI18n()
  
  const [institution, setInstitution] = useState(null)
  const [courses, setCourses] = useState([])
  const [loading, setLoading] = useState(true)
  const [expanded, setExpanded] = useState(null)

  useEffect(() => {
    if (id) {
      loadData()
    }
  }, [id])

  async function loadData() {
    setLoading(true)
    try {
      const [instData, coursesData] = await Promise.all([
        getInstitutionById(id),
        getInstitutionCourses(id)
      ])
      
      setInstitution(instData)
      setCourses(coursesData)
    } catch (error) {
      toast.error('Failed to load institution: ' + error.message)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Spinner size="lg" />
      </div>
    )
  }

  if (!institution) {
    return (
      <div className="text-center py-16">
        <Building2 size={48} className="mx-auto mb-4 text-stone-400" />
        <h3 className="text-lg font-semibold text-stone-700">Institution not found</h3>
        <Link to="/institutions" className="text-ink hover:underline mt-4 inline-block">
          Back to institutions
        </Link>
      </div>
    )
  }

  const campusGroups = {}
  if (institution.campuses) {
    institution.campuses.forEach(campus => {
      const province = campus.province || 'Unknown'
      if (!campusGroups[province]) {
        campusGroups[province] = []
      }
      campusGroups[province].push(campus)
    })
  }

  const qualificationCounts = {}
  courses.forEach(course => {
    const qType = course.qualification_type || 'Unknown'
    qualificationCounts[qType] = (qualificationCounts[qType] || 0) + 1
  })

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="border-b border-stone-300 pb-6">
        <Link to="/institutions" className="inline-flex items-center gap-2 text-sm text-stone-500 hover:text-ink mb-4">
          <ChevronRight size={16} className="rotate-180" /> Back to institutions
        </Link>
        <div className="flex items-start gap-4">
          <div className="w-20 h-20 bg-gradient-to-br from-ink to-stone-800 rounded-xl flex items-center justify-center flex-shrink-0">
            <Building2 size={48} className="text-white" />
          </div>
          <div className="flex-1">
            <h1 className="page-title">{institution.institution_name}</h1>
            <div className="flex items-center gap-3 mt-2">
              <span className={`inline-flex items-center px-3 py-1.5 rounded-lg text-sm font-medium
                ${institution.institution_type.includes('Public') ? 'bg-blue-100 text-blue-800' : 'bg-purple-100 text-purple-800'}`}>
                {institution.institution_type}
              </span>
              <span className={`inline-flex items-center px-3 py-1.5 rounded-lg text-sm font-medium
                ${institution.verification_status === 'verified' ? 'bg-emerald-100 text-emerald-700' : 'bg-stone-200 text-stone-600'}`}>
                {institution.verification_status === 'verified' && <CheckCircle size={16} className="mr-1.5" />}
                {institution.verification_status.replace('_', ' ')}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        {/* Left Column - Overview & Contact */}
        <div className="space-y-6">
          {/* Overview */}
          <div className="bg-white rounded-xl border border-stone-200 overflow-hidden">
            <div className="p-5 border-b border-stone-200 bg-stone-50">
              <h3 className="font-semibold text-sm uppercase tracking-widest flex items-center gap-2">
                <Building2 size={16} /> Overview
              </h3>
            </div>
            <div className="p-5 space-y-4">
              {institution.province && (
                <div className="flex items-start gap-3">
                  <MapPin className="text-stone-400 flex-shrink-0 mt-0.5" size={18} />
                  <div>
                    <p className="text-xs text-stone-500 uppercase tracking-widest">Province</p>
                    <p className="text-sm font-medium">{institution.province}</p>
                  </div>
                </div>
              )}
              {institution.city && (
                <div className="flex items-start gap-3">
                  <MapPin className="text-stone-400 flex-shrink-0 mt-0.5" size={18} />
                  <div>
                    <p className="text-xs text-stone-500 uppercase tracking-widest">City</p>
                    <p className="text-sm font-medium">{institution.city}</p>
                  </div>
                </div>
              )}
              {institution.official_website && (
                <div className="flex items-start gap-3">
                  <Globe className="text-stone-400 flex-shrink-0 mt-0.5" size={18} />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-stone-500 uppercase tracking-widest">Official Website</p>
                    <a href={institution.official_website} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-ink hover:underline break-all">
                      {institution.official_website}
                    </a>
                  </div>
                </div>
              )}
              {institution.general_application_url && (
                <div className="flex items-start gap-3">
                  <ChevronRight className="text-stone-400 flex-shrink-0 mt-0.5" size={18} />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-stone-500 uppercase tracking-widest">General Application Portal</p>
                    <a href={institution.general_application_url} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-ink hover:underline break-all">
                      {institution.general_application_url}
                    </a>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Contact */}
          <div className="bg-white rounded-xl border border-stone-200 overflow-hidden">
            <div className="p-5 border-b border-stone-200 bg-stone-50">
              <h3 className="font-semibold text-sm uppercase tracking-widest flex items-center gap-2">
                <Users size={16} /> Contact Information
              </h3>
            </div>
            <div className="p-5 space-y-4">
              {institution.contact_email && (
                <div className="flex items-start gap-3">
                  <Mail className="text-stone-400 flex-shrink-0 mt-0.5" size={18} />
                  <div>
                    <p className="text-xs text-stone-500 uppercase tracking-widest">Email</p>
                    <a href={`mailto:${institution.contact_email}`} className="text-sm font-medium hover:underline">
                      {institution.contact_email}
                    </a>
                  </div>
                </div>
              )}
              {institution.contact_number && (
                <div className="flex items-start gap-3">
                  <Phone className="text-stone-400 flex-shrink-0 mt-0.5" size={18} />
                  <div>
                    <p className="text-xs text-stone-500 uppercase tracking-widest">Phone</p>
                    <a href={`tel:${institution.contact_number}`} className="text-sm font-medium hover:underline">
                      {institution.contact_number}
                    </a>
                  </div>
                </div>
              )}
              {institution.physical_address && (
                <div className="flex items-start gap-3">
                  <MapPin className="text-stone-400 flex-shrink-0 mt-0.5" size={18} />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-stone-500 uppercase tracking-widest">Physical Address</p>
                    <p className="text-sm font-medium">{institution.physical_address}</p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Statistics */}
          <div className="bg-white rounded-xl border border-stone-200 overflow-hidden">
            <div className="p-5 border-b border-stone-200 bg-stone-50">
              <h3 className="font-semibold text-sm uppercase tracking-widest flex items-center gap-2">
                <Award size={16} /> Statistics
              </h3>
            </div>
            <div className="p-5">
              <div className="grid grid-cols-2 gap-4">
                <div className="text-center p-3 bg-stone-50 rounded-lg">
                  <div className="font-serif text-2xl text-ink">{courses.length}</div>
                  <p className="text-xs text-stone-500 uppercase tracking-widest mt-1">Courses</p>
                </div>
                <div className="text-center p-3 bg-stone-50 rounded-lg">
                  <div className="font-serif text-2xl text-ink">
                    {institution.campuses?.length || 0}
                  </div>
                  <p className="text-xs text-stone-500 uppercase tracking-widest mt-1">Campuses</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column - Campuses & Courses */}
        <div className="space-y-6">
          {/* Campuses */}
          {institution.campuses && institution.campuses.length > 0 && (
            <div className="bg-white rounded-xl border border-stone-200 overflow-hidden">
              <div className="p-5 border-b border-stone-200 bg-stone-50">
                <h3 className="font-semibold text-sm uppercase tracking-widest flex items-center gap-2">
                  <MapPin size={16} /> Campuses ({institution.campuses.length})
                </h3>
              </div>
              <div className="p-5 space-y-4">
                {Object.entries(campusGroups).map(([province, campuses]) => (
                  <div key={province}>
                    <h4 className="font-medium text-stone-900 mb-2">{province}</h4>
                    <div className="space-y-2">
                      {campuses.map(campus => (
                        <div key={campus.id} className="flex items-start gap-2 text-sm text-stone-600">
                          <MapPin size={16} className="text-stone-400 flex-shrink-0 mt-0.5" />
                          <div>
                            <p className="font-medium">{campus.campus_name}</p>
                            {campus.address && <p className="text-xs text-stone-500">{campus.address}</p>}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Courses by Qualification */}
          <div className="bg-white rounded-xl border border-stone-200 overflow-hidden">
            <div className="p-5 border-b border-stone-200 bg-stone-50">
              <h3 className="font-semibold text-sm uppercase tracking-widest flex items-center gap-2">
                <BookOpen size={16} /> Available Courses
              </h3>
            </div>
            <div className="divide-y divide-stone-200">
              {Object.entries(qualificationCounts).map(([qType, count]) => (
                <button
                  key={qType}
                  onClick={() => navigate(`/courses?qualification=${qType}&institution=${institution.id}`)}
                  className="w-full px-5 py-3 hover:bg-stone-50 flex items-center justify-between text-left transition-colors"
                >
                  <span className="font-medium text-stone-900">{qType}</span>
                  <span className="text-sm text-stone-500">{count} course{count !== 1 ? 's' : ''}</span>
                </button>
              ))}
              {Object.keys(qualificationCounts).length === 0 && (
                <div className="p-8 text-center text-stone-500">
                  No courses available
                </div>
              )}
            </div>
          </div>

          {/* Verification Info */}
          {institution.last_verified_at && (
            <div className="bg-amber-50 rounded-xl border border-amber-200 p-5">
              <div className="flex items-start gap-3">
                <Clock className="text-amber-600 flex-shrink-0 mt-0.5" size={18} />
                <div>
                  <p className="text-xs font-semibold text-amber-800 uppercase tracking-widest mb-1">Last Verified</p>
                  <p className="text-sm text-amber-900">
                    {new Date(institution.last_verified_at).toLocaleDateString('en-ZA', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    })}
                  </p>
                  <p className="text-xs text-amber-700 mt-2">
                    Information verified by our team. Always confirm with the official institution website.
                  </p>
                </div>
              </div>
            </div>
          )}

          {institution.description && (
            <div className="bg-white rounded-xl border border-stone-200 overflow-hidden">
              <div className="p-5 border-b border-stone-200 bg-stone-50">
                <h3 className="font-semibold text-sm uppercase tracking-widest">About</h3>
              </div>
              <div className="p-5 text-sm text-stone-600 leading-relaxed">
                {institution.description}
              </div>
            </div>
          )}

          {institution.accreditation_information && (
            <div className="bg-white rounded-xl border border-stone-200 overflow-hidden">
              <div className="p-5 border-b border-stone-200 bg-stone-50">
                <h3 className="font-semibold text-sm uppercase tracking-widest flex items-center gap-2">
                  <Award size={16} /> Accreditation
                </h3>
              </div>
              <div className="p-5 text-sm text-stone-600 leading-relaxed">
                {institution.accreditation_information}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
