import { Fragment, useState, useEffect } from 'react'
import {
  BookOpen, Plus, Search, Edit, Trash2, Eye, MapPin, ShieldCheck, XCircle,
  MoreHorizontal, ChevronDown, ChevronUp, Filter
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useAdmin } from '../context/AdminContext'
import { getCourses, deleteCourse, verifyCourse, archiveCourse } from '../lib/adminApi'
import toast from 'react-hot-toast'
import Spinner from '../components/Spinner'
import { useI18n } from '../context/I18nContext'

export default function AdminCourses() {
  const { tr } = useI18n()
  const navigate = useNavigate()
  const { is_admin } = useAdmin()
  
  const [courses, setCourses] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterInstitution, setFilterInstitution] = useState('')
  const [filterType, setFilterType] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [page, setPage] = useState(1)
  const [limit] = useState(10)

  useEffect(() => {
    loadCourses()
  }, [page, filterInstitution, filterType, filterStatus, searchTerm])

  async function loadCourses() {
    setLoading(true)
    try {
      const params = {
        search: searchTerm || undefined,
        institutionId: filterInstitution || undefined,
        qualification: filterType || undefined,
        status: filterStatus || undefined,
        page,
        limit
      }
      
      const data = await getCourses(params)
      setCourses(data.data)
    } catch (error) {
      toast.error(error.message || 'Failed to load courses')
    } finally {
      setLoading(false)
    }
  }

  async function handleDelete(id) {
    if (!confirm('Are you sure you want to delete this course?')) return

    try {
      await deleteCourse(id)
      toast.success('Course deleted successfully')
      loadCourses()
    } catch (error) {
      toast.error(error.message || 'Failed to delete course')
    }
  }

  async function handleVerify(id, verified = true) {
    try {
      await verifyCourse(id, verified)
      toast.success(`Course ${verified ? 'verified' : 'unverified'} successfully`)
      loadCourses()
    } catch (error) {
      toast.error(error.message || 'Failed to update verification status')
    }
  }

  async function handleArchive(id, archived = true) {
    try {
      await archiveCourse(id, archived)
      toast.success(`Course ${archived ? 'archived' : 'unarchived'} successfully`)
      loadCourses()
    } catch (error) {
      toast.error(error.message || 'Failed to update archive status')
    }
  }

  const institutionTypes = [
    'Public University', 'Private University', 'Public TVET College',
    'Private College', 'Private Higher Education Institution', 'Other'
  ]

  const qualificationTypes = [
    'Certificate', 'Diploma', 'Degree (Bachelor)', 'Honours Degree',
    "Master's Degree", 'Doctoral Degree', 'Short Course', 'Micro-credential'
  ]

  const statusOptions = ['verified', 'unverified', 'under_review', 'rejected']

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="page-title">{tr('course_catalogue')}</h2>
          <p className="page-sub">Manage course offerings from institutions</p>
        </div>
        {is_admin && (
          <button
            onClick={() => navigate('/admin/courses/add')}
            className="btn-primary flex items-center gap-2"
          >
            <Plus size={18} />
            Add Course
          </button>
        )}
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-xl border border-stone-200 p-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" size={18} />
            <input
              type="text"
              placeholder="Search courses..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="input pl-10"
            />
          </div>
          <select
            value={filterInstitution}
            onChange={(e) => setFilterInstitution(e.target.value)}
            className="input"
          >
            <option value="">All Institutions</option>
            {/* This would be populated from institutions API */}
          </select>
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="input"
          >
            <option value="">All Qualifications</option>
            {qualificationTypes.map(type => (
              <option key={type} value={type}>{type}</option>
            ))}
          </select>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="input"
          >
            <option value="">All Statuses</option>
            {statusOptions.map(status => (
              <option key={status} value={status}>{status.replace('_', ' ')}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Courses Table */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Spinner size="lg" />
        </div>
      ) : courses.length === 0 ? (
        <div className="text-center py-12">
          <BookOpen size={48} className="mx-auto mb-4 text-stone-400" />
          <h3 className="text-lg font-semibold text-stone-700">No courses found</h3>
          <p className="text-stone-500 mt-2">Try adjusting your filters or add a new course</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-stone-200 overflow-hidden">
          <table className="w-full">
            <thead className="bg-stone-50 border-b border-stone-200">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-semibold text-stone-500 uppercase tracking-wider">Course</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-stone-500 uppercase tracking-wider">Institution</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-stone-500 uppercase tracking-wider">Qualification</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-stone-500 uppercase tracking-wider">APS</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-stone-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-4 text-right text-xs font-semibold text-stone-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200">
              {courses.map((course) => (
                <Fragment key={course.id}>
                  <tr className="hover:bg-stone-50">
                    <td className="px-6 py-4">
                      <div className="flex items-start gap-3">
                        <div className="flex-shrink-0 w-12 h-12 bg-blue-50 rounded-lg flex items-center justify-center">
                          <BookOpen size={24} className="text-blue-600" />
                        </div>
                        <div>
                          <p className="font-semibold text-stone-900">{course.course_name}</p>
                          <p className="text-xs text-stone-500 mt-0.5">
                            {course.faculty || 'No faculty specified'}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <p className="text-sm text-stone-900">
                        {course.institutions?.institution_name || 'Unknown institution'}
                      </p>
                    </td>
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800">
                        {course.qualification_type}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-stone-600">
                      {course.minimum_aps || '-'}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium
                        ${course.verification_status === 'verified' ? 'bg-emerald-100 text-emerald-800' :
                          course.verification_status === 'unverified' ? 'bg-stone-200 text-stone-800' :
                          'bg-amber-100 text-amber-800'}`}>
                        {course.verification_status.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {is_admin && (
                          <button
                            onClick={() => navigate(`/admin/courses/${course.id}/edit`)}
                            className="p-2 text-stone-500 hover:text-ink rounded-lg hover:bg-stone-100 transition-colors"
                            title="Edit"
                          >
                            <Edit size={16} />
                          </button>
                        )}
                        <button
                          onClick={() => navigate(`/admin/courses/${course.id}`)}
                          className="p-2 text-stone-500 hover:text-ink rounded-lg hover:bg-stone-100 transition-colors"
                          title="View Details"
                        >
                          <Eye size={16} />
                        </button>
                        {is_admin && (
                          <>
                            <button
                              onClick={() => handleVerify(course.id, course.verification_status !== 'verified')}
                              className="p-2 text-stone-500 hover:text-emerald-600 rounded-lg hover:bg-emerald-50 transition-colors"
                              title={course.verification_status === 'verified' ? 'Unverify' : 'Verify'}
                            >
                              {course.verification_status === 'verified' ? <XCircle size={16} /> : <ShieldCheck size={16} />}
                            </button>
                            <button
                              onClick={() => handleArchive(course.id, course.is_active)}
                              className="p-2 text-stone-500 hover:text-amber-600 rounded-lg hover:bg-amber-50 transition-colors"
                              title={course.is_active ? 'Archive' : 'Activate'}
                            >
                              {course.is_active ? <ShieldCheck size={16} className="rotate-45" /> : <ShieldCheck size={16} />}
                            </button>
                            <button
                              onClick={() => handleDelete(course.id)}
                              className="p-2 text-stone-500 hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors"
                              title="Delete"
                            >
                              <Trash2 size={16} />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
