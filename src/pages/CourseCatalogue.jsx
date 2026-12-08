import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  Search, Filter, ChevronRight, BookOpen, Clock, Award, Globe,
  Users, GraduationCap, Save, Bookmark, ChevronDown, ChevronUp, CheckCircle, AlertCircle
} from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { getCourses, getCourseCategories, getInstitutionTypes, getQualificationTypes, getStudyModes, getProvinces } from '../lib/courseCatalogApi'
import { getSavedCourses, saveCourse, unsaveCourse, isCourseSaved } from '../lib/courseCatalogApi'
import toast from 'react-hot-toast'
import Spinner from '../components/Spinner'
import { useI18n } from '../context/I18nContext'

export default function CourseCatalogue() {
  const { tr } = useI18n()
  const [searchParams, setSearchParams] = useSearchParams()
  
  const [courses, setCourses] = useState([])
  const [savedCourses, setSavedCourses] = useState([])
  const [loading, setLoading] = useState(true)
  const [savingCourse, setSavingCourse] = useState(null)
  
  // Search parameters from URL
  const [searchTerm, setSearchTerm] = useState(searchParams.get('search') || '')
  const [filterInstitution, setFilterInstitution] = useState(searchParams.get('institution') || '')
  const [filterType, setFilterType] = useState(searchParams.get('type') || '')
  const [filterProvince, setFilterProvince] = useState(searchParams.get('province') || '')
  const [filterQualification, setFilterQualification] = useState(searchParams.get('qualification') || '')
  const [filterCategory, setFilterCategory] = useState(searchParams.get('category') || '')
  const [filterStudyMode, setFilterStudyMode] = useState(searchParams.get('studyMode') || '')
  const [filterMinAps, setFilterMinAps] = useState(searchParams.get('minAps') || '')
  const [filterMaxAps, setFilterMaxAps] = useState(searchParams.get('maxAps') || '')
  
  const [page, setPage] = useState(parseInt(searchParams.get('page') || '1'))
  const [limit] = useState(16)

  const categories = getCourseCategories()
  const institutionTypes = getInstitutionTypes()
  const qualificationTypes = getQualificationTypes()
  const studyModes = getStudyModes()
  const provinces = getProvinces()

  useEffect(() => {
    loadCourses()
    loadSavedCourses()
  }, [page, searchParams])

  async function loadCourses() {
    setLoading(true)
    try {
      const params = {
        search: searchTerm || undefined,
        institutionId: filterInstitution || undefined,
        type: filterType || undefined,
        province: filterProvince || undefined,
        qualification: filterQualification || undefined,
        category: filterCategory || undefined,
        studyMode: filterStudyMode || undefined,
        minAps: filterMinAps ? parseInt(filterMinAps) : undefined,
        maxAps: filterMaxAps ? parseInt(filterMaxAps) : undefined,
        page,
        limit
      }
      
      const data = await getCourses(params)
      setCourses(data.data || [])
      setPage(page)
    } catch (error) {
      toast.error('Failed to load courses: ' + error.message)
    } finally {
      setLoading(false)
    }
  }

  async function loadSavedCourses() {
    try {
      const data = await getSavedCourses()
      setSavedCourses(data || [])
    } catch (error) {
      // Don't show error - user might not be logged in
    }
  }

  async function toggleSave(courseId, e) {
    e.stopPropagation()
    setSavingCourse(courseId)
    
    try {
      const isSaved = savedCourses.some(c => c.course_id === courseId)
      
      if (isSaved) {
        await unsaveCourse(courseId)
        setSavedCourses(prev => prev.filter(c => c.course_id !== courseId))
        toast.success('Course removed from saved')
      } else {
        await saveCourse(courseId)
        await loadSavedCourses()
        toast.success('Course saved')
      }
    } catch (error) {
      toast.error(error.message || 'Failed to update saved status')
    } finally {
      setSavingCourse(null)
    }
  }

  const handleFilterChange = (param, value) => {
    const params = new URLSearchParams(searchParams)
    
    if (value) {
      params.set(param, value)
    } else {
      params.delete(param)
    }
    
    params.set('page', '1')
    setSearchParams(params)
  }

  const filteredCourses = courses

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b border-stone-300 pb-6">
        <h1 className="page-title">{tr('course_catalogue')}</h1>
        <p className="page-sub">Browse courses from South African institutions</p>
      </div>

      {/* Filters Bar */}
      <div className="bg-white rounded-xl border border-stone-200 overflow-hidden">
        <div className="p-4 border-b border-stone-200">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="relative md:col-span-2">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" size={18} />
              <input
                type="text"
                placeholder="Search courses..."
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value)
                  handleFilterChange('search', e.target.value)
                }}
                className="input pl-10 w-full"
              />
            </div>
            <select
              value={filterType}
              onChange={(e) => handleFilterChange('type', e.target.value)}
              className="input"
            >
              <option value="">All Institution Types</option>
              {institutionTypes.map(type => (
                <option key={type.value} value={type.value}>{type.label}</option>
              ))}
            </select>
            <select
              value={filterProvince}
              onChange={(e) => handleFilterChange('province', e.target.value)}
              className="input"
            >
              <option value="">All Provinces</option>
              {provinces.map(p => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
        </div>

        <div className="p-4 grid grid-cols-1 md:grid-cols-4 gap-4">
          <select
            value={filterQualification}
            onChange={(e) => handleFilterChange('qualification', e.target.value)}
            className="input"
          >
            <option value="">All Qualifications</option>
            {qualificationTypes.map(q => (
              <option key={q.value} value={q.value}>{q.label}</option>
            ))}
          </select>
          <select
            value={filterCategory}
            onChange={(e) => handleFilterChange('category', e.target.value)}
            className="input"
          >
            <option value="">All Categories</option>
            {categories.map(cat => (
              <option key={cat.category_name} value={cat.category_name}>{cat.category_name}</option>
            ))}
          </select>
          <select
            value={filterStudyMode}
            onChange={(e) => handleFilterChange('studyMode', e.target.value)}
            className="input"
          >
            <option value="">All Study Modes</option>
            {studyModes.map(mode => (
              <option key={mode.value} value={mode.value}>{mode.label}</option>
            ))}
          </select>
          <div className="flex gap-2">
            <input
              type="number"
              min="0"
              max="60"
              placeholder="Min APS"
              value={filterMinAps}
              onChange={(e) => handleFilterChange('minAps', e.target.value)}
              className="input flex-1"
            />
            <input
              type="number"
              min="0"
              max="60"
              placeholder="Max APS"
              value={filterMaxAps}
              onChange={(e) => handleFilterChange('maxAps', e.target.value)}
              className="input flex-1"
            />
          </div>
        </div>
      </div>

      {/* Results Info */}
      <div className="flex items-center justify-between">
        <span className="text-sm text-stone-500">
          Showing {filteredCourses.length} of {filteredCourses.length} courses
        </span>
        <div className="flex items-center gap-2 text-sm text-stone-500">
          <Filter size={16} />
          <span>{Object.values({searchTerm, filterType, filterProvince, filterQualification, filterCategory, filterStudyMode, filterMinAps, filterMaxAps}).filter(v => v).length} filters active</span>
        </div>
      </div>

      {/* Courses Grid */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Spinner size="lg" />
        </div>
      ) : filteredCourses.length === 0 ? (
        <div className="text-center py-16">
          <BookOpen size={48} className="mx-auto mb-4 text-stone-400" />
          <h3 className="text-lg font-semibold text-stone-700">No courses found</h3>
          <p className="text-stone-500 mt-2">Try adjusting your filters or search terms</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredCourses.map((course) => (
            <div key={course.id} className="bg-white rounded-xl border border-stone-200 overflow-hidden hover:shadow-lg transition-shadow flex flex-col">
              <div className="p-4 flex-1">
                <div className="flex items-start gap-3 mb-3">
                  <div className="w-10 h-10 bg-stone-100 rounded-lg flex items-center justify-center flex-shrink-0">
                    <GraduationCap size={20} className="text-stone-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-serif text-lg font-semibold text-stone-900 truncate" title={course.course_name}>
                      {course.course_name}
                    </h3>
                    <p className="text-xs text-stone-600 truncate" title={course.institutions?.institution_name}>
                      {course.institutions?.institution_name || 'Unknown Institution'}
                    </p>
                  </div>
                </div>

                <div className="space-y-2 mb-3">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-purple-100 text-purple-800">
                      {course.qualification_type}
                    </span>
                    {course.study_mode && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800">
                        {course.study_mode}
                      </span>
                    )}
                    {course.minimum_aps && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-emerald-100 text-emerald-800">
                        <Award size={12} className="mr-1" /> {course.minimum_aps} APS
                      </span>
                    )}
                  </div>
                  {course.province && (
                    <div className="flex items-center text-xs text-stone-500">
                      <ChevronRight size={14} className="rotate-90 mr-1" /> {course.province}
                    </div>
                  )}
                  {course.duration_years && (
                    <div className="flex items-center text-xs text-stone-500">
                      <Clock size={14} className="mr-1" /> {course.duration_years} year{course.duration_years !== 1 ? 's' : ''}
                    </div>
                  )}
                </div>

                {course.course_intakes && course.course_intakes.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-stone-100">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-stone-500">Next intake:</span>
                      <span className="font-medium text-stone-900">
                        {course.course_intakes[0].academic_year}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              <div className="p-4 border-t border-stone-100 bg-stone-50">
                <div className="flex items-center justify-between">
                  <Link
                    to={`/courses/${course.id}`}
                    className="btn-secondary text-xs flex items-center gap-1.5"
                  >
                    Details <ChevronRight size={14} />
                  </Link>
                  <button
                    onClick={(e) => toggleSave(course.id, e)}
                    disabled={savingCourse === course.id}
                    className={`p-2 rounded-lg transition-colors ${
                      savedCourses.some(c => c.course_id === course.id)
                        ? 'bg-ink text-white'
                        : 'bg-white text-stone-400 hover:text-ink hover:bg-stone-100'
                    }`}
                  >
                    <Bookmark size={18} fill={savedCourses.some(c => c.course_id === course.id) ? "currentColor" : "none"} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {filteredCourses.length > 0 && (
        <div className="flex items-center justify-center gap-2 mt-8">
          <button
            onClick={() => setPage(p => Math.max(1, p - 1))}
            disabled={page === 1}
            className="px-4 py-2 text-sm border border-stone-300 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-stone-50"
          >
            Previous
          </button>
          <span className="text-sm text-stone-500">
            Page {page} of {Math.ceil(filteredCourses.length / limit) || 1}
          </span>
          <button
            onClick={() => setPage(p => p + 1)}
            disabled={filteredCourses.length < limit}
            className="px-4 py-2 text-sm border border-stone-300 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-stone-50"
          >
            Next
          </button>
        </div>
      )}
    </div>
  )
}
