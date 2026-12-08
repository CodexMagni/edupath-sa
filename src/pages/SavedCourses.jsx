import { useState, useEffect } from 'react'
import { Bookmark, Trash2, ArrowLeftRight, ExternalLink, Filter, Search, Calendar } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { getSavedCourses, unsaveCourse, getSavedCoursesByIds } from '../lib/savedCoursesApi'
import { getCourseById } from '../lib/courseCatalogApi'
import toast from 'react-hot-toast'
import Spinner from '../components/Spinner'
import { useI18n } from '../context/I18nContext'
import { Link } from 'react-router-dom'

export default function SavedCourses() {
  const { user, profile } = useAuth()
  const { tr } = useI18n()
  const [savedCourses, setSavedCourses] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [comparisonCourses, setComparisonCourses] = useState([])
  const [showComparison, setShowComparison] = useState(false)

  useEffect(() => {
    if (user) {
      loadSavedCourses()
    }
  }, [user])

  async function loadSavedCourses() {
    setLoading(true)
    try {
      const data = await getSavedCourses({ search: searchTerm })
      setSavedCourses(data.data)
    } catch (error) {
      toast.error('Failed to load saved courses: ' + error.message)
    } finally {
      setLoading(false)
    }
  }

  async function handleUnsave(courseId) {
    if (!window.confirm('Remove this course from your saved list?')) return

    try {
      await unsaveCourse(courseId)
      toast.success('Course removed from saved')
      setSavedCourses(prev => prev.filter(c => c.course_id !== courseId))
    } catch (error) {
      toast.error('Failed to remove course: ' + error.message)
    }
  }

  async function toggleComparison(courseId) {
    if (comparisonCourses.includes(courseId)) {
      setComparisonCourses(prev => prev.filter(id => id !== courseId))
    } else {
      if (comparisonCourses.length >= 3) {
        toast.error('You can compare up to 3 courses at a time')
        return
      }
      setComparisonCourses(prev => [...prev, courseId])
    }
  }

  async function handleCompare() {
    if (comparisonCourses.length < 2) {
      toast.error('Please select at least 2 courses to compare')
      return
    }

    try {
      const comparisonData = await getCourseByIds(comparisonCourses)
      // Store comparison data temporarily or navigate to comparison page
      console.log('Comparison data:', comparisonData)
      toast.success(`Ready to compare ${comparisonCourses.length} courses`)
    } catch (error) {
      toast.error('Failed to load comparison data: ' + error.message)
    }
  }

  async function getCourseByIds(courseIds) {
    const courses = []
    for (const courseId of courseIds) {
      try {
        const course = await getCourseById(courseId)
        courses.push(course)
      } catch (error) {
        console.error(`Failed to load course ${courseId}:`, error)
      }
    }
    return courses
  }

  const filteredCourses = savedCourses.filter(course =>
    course.courses?.course_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    course.courses?.institution_name?.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const comparisonStats = {
    totalSaved: savedCourses.length,
    inComparison: comparisonCourses.length
  }

  return (
    <div className="space-y-8">
      {/* Page header */}
      <div className="border-b border-stone-300 pb-8">
        <p className="section-label mb-3">{tr('saved')}</p>
        <h1 className="page-title">{tr('saved_courses')}</h1>
        <p className="page-sub">{tr('saved_courses_subtitle')}</p>
      </div>

      {/* Stats bar */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="bg-stone-100 px-4 py-2 rounded-lg">
            <span className="text-2xl font-bold text-ink">{comparisonStats.totalSaved}</span>
            <span className="text-sm text-stone-600 ml-2">Saved Courses</span>
          </div>
          <div className={`px-4 py-2 rounded-lg ${comparisonStats.inComparison > 0 ? 'bg-blue-100' : 'bg-stone-100'}`}>
            <span className="text-2xl font-bold text-blue-600">{comparisonStats.inComparison}</span>
            <span className="text-sm text-stone-600 ml-2">Selected for Comparison</span>
          </div>
        </div>

        {comparisonCourses.length >= 2 && (
          <button
            onClick={handleCompare}
            className="btn-primary flex items-center gap-2 px-6"
          >
            <ArrowLeftRight size={18} />
            Compare Courses
          </button>
        )}
      </div>

      {/* Search and filters */}
      <div className="bg-white rounded-xl border border-stone-200 p-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" size={18} />
          <input
            type="text"
            placeholder="Search saved courses..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="input pl-10 w-full"
          />
        </div>
      </div>

      {/* Saved courses grid */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Spinner size="lg" />
        </div>
      ) : filteredCourses.length === 0 ? (
        <div className="bg-white rounded-xl border border-stone-200 p-12 text-center">
          <Bookmark size={64} className="mx-auto mb-4 text-stone-300" />
          <h3 className="text-lg font-semibold text-stone-700">No saved courses found</h3>
          <p className="text-stone-500 mt-2">
            {searchTerm ? 'Try adjusting your search' : 'Browse courses and save those you want to track'}
          </p>
          <Link to="/courses" className="btn-primary mt-4">
            Browse Course Catalogue
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCourses.map((saved, index) => {
            const course = saved.courses
            if (!course) return null

            const isComparing = comparisonCourses.includes(course.id)
            const inRow = index % 3 === 0

            return (
              <div key={course.id} className={`bg-white rounded-xl border overflow-hidden hover:shadow-lg transition-shadow ${isComparing ? 'border-blue-500 ring-1 ring-blue-100' : 'border-stone-200'}`}>
                <div className="p-5">
                  <div className="flex items-start gap-4 mb-4">
                    <div className="w-14 h-14 bg-gradient-to-br from-ink to-stone-800 rounded-lg flex items-center justify-center flex-shrink-0">
                      <Bookmark size={32} className="text-white" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-serif text-xl font-semibold text-stone-900 truncate" title={course.course_name}>
                        {course.course_name}
                      </h3>
                      <p className="text-stone-600 text-sm truncate">{course.institution_name}</p>
                      <p className="text-stone-400 text-xs mt-1">{course.qualification_type}</p>
                    </div>
                  </div>

                  <div className="space-y-2 mb-4">
                    <div className="flex items-center text-sm text-stone-600">
                      <span className="w-24 text-stone-400">Province:</span>
                      <span>{course.province || 'N/A'}</span>
                    </div>
                    <div className="flex items-center text-sm text-stone-600">
                      <span className="w-24 text-stone-400">Study Mode:</span>
                      <span>{course.study_mode || 'N/A'}</span>
                    </div>
                    <div className="flex items-center text-sm text-stone-600">
                      <span className="w-24 text-stone-400">APS Required:</span>
                      <span>{course.minimum_aps ? `${course.minimum_aps} points` : 'N/A'}</span>
                    </div>
                    <div className="flex items-center text-sm text-stone-600">
                      <span className="w-24 text-stone-400">Duration:</span>
                      <span>{course.duration_years ? `${course.duration_years} years` : 'N/A'}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 mt-4 pt-4 border-t border-stone-100">
                    <button
                      onClick={() => toggleComparison(course.id)}
                      className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-colors ${
                        isComparing
                          ? 'bg-blue-50 text-blue-700 border border-blue-200'
                          : 'bg-stone-50 text-stone-600 border border-stone-200 hover:bg-stone-100'
                      }`}
                    >
                      {isComparing ? 'Selected' : 'Compare'}
                    </button>

                    <Link
                      to={`/courses/${course.id}`}
                      className="btn-secondary text-xs py-2 px-4 flex items-center gap-1.5"
                    >
                      Details
                    </Link>

                    <button
                      onClick={() => handleUnsave(course.id)}
                      className="text-stone-400 hover:text-rose-600 p-2"
                      title="Remove from saved"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Comparison Info */}
      {showComparison && comparisonCourses.length > 0 && (
        <div className="bg-blue-50 border border-blue-100 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-blue-900">Course Comparison</h3>
            <button
              onClick={() => setShowComparison(false)}
              className="text-blue-700 hover:text-blue-900 text-sm"
            >
              Close
            </button>
          </div>
          <p className="text-sm text-blue-800 mb-4">
            Select {3 - comparisonCourses.length} more course{3 - comparisonCourses.length !== 1 ? 's' : ''} to enable comparison
          </p>
          <div className="flex items-center gap-2">
            <ArrowLeftRight className="text-blue-600" />
            <span className="text-sm text-blue-700">
              {comparisonCourses.length}/3 courses selected
            </span>
          </div>
        </div>
      )}
    </div>
  )
}
