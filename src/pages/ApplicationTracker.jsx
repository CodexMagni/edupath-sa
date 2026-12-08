import { useState, useEffect } from 'react'
import { FolderOpen, Plus, Filter, Search, Calendar, Clock, CheckCircle, AlertCircle, Trash2, Edit, ExternalLink, Save } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { api } from '../lib/api'
import { getApplications, createApplication, updateApplication, deleteApplication, getApplicationStats, getApplicationActivityLog, APPLICATION_STATUSES, getStatusLabel, getStatusColor, logApplicationActivity } from '../lib/applicationApi'
import { getCourseById } from '../lib/courseCatalogApi'
import toast from 'react-hot-toast'
import Spinner from '../components/Spinner'
import { useI18n } from '../context/I18nContext'
import { Link } from 'react-router-dom'

const STATUS_OPTIONS = Object.entries(APPLICATION_STATUSES).map(([key, value]) => ({
  value: key,
  label: value.label
}))

export default function ApplicationTracker() {
  const { user, profile } = useAuth()
  const { tr } = useI18n()
  const [applications, setApplications] = useState([])
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [editingApplication, setEditingApplication] = useState(null)
  const [showNewModal, setShowNewModal] = useState(false)
  const [activityLog, setActivityLog] = useState([])
  const [selectedApplicationId, setSelectedApplicationId] = useState(null)

  // Load applications and stats on mount
  useEffect(() => {
    if (user) {
      loadApplications()
      loadStats()
    }
  }, [user])

  // Load activity log when application is selected
  useEffect(() => {
    if (selectedApplicationId) {
      loadActivityLog(selectedApplicationId)
    }
  }, [selectedApplicationId])

  async function loadApplications() {
    setLoading(true)
    try {
      const data = await getApplications({ search: searchTerm })
      setApplications(data.data)
    } catch (error) {
      toast.error('Failed to load applications: ' + error.message)
    } finally {
      setLoading(false)
    }
  }

  async function loadStats() {
    try {
      const data = await getApplicationStats()
      setStats(data)
    } catch (error) {
      console.error('Failed to load stats:', error)
    }
  }

  async function loadActivityLog(applicationId) {
    try {
      const data = await getApplicationActivityLog(applicationId)
      setActivityLog(data)
    } catch (error) {
      console.error('Failed to load activity log:', error)
    }
  }

  // Filter applications
  const filteredApplications = applications.filter(app => {
    const matchesSearch = app.courses?.course_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      app.institutions?.institution_name?.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesStatus = !filterStatus || app.status === filterStatus
    return matchesSearch && matchesStatus
  })

  // Handle new application
  async function handleCreateApplication(e) {
    e.preventDefault()
    if (!user) {
      toast.error('Please sign in to create an application')
      return
    }

    const form = e.target
    const applicationData = {
      course_id: form.course_id.value,
      institution_id: form.institution_id.value,
      application_year: Number(form.application_year.value),
      application_url: form.application_url.value || null,
      application_deadline: form.application_deadline.value || null,
      application_reference: form.application_reference.value || null,
      status: form.status.value,
      notes: form.notes.value || null
    }

    try {
      const data = await createApplication(applicationData)
      toast.success('Application created successfully')
      setShowNewModal(false)
      setEditingApplication(null)
      loadApplications()
      loadStats()
    } catch (error) {
      toast.error('Failed to create application: ' + error.message)
    }
  }

  // Handle update application
  async function handleUpdateApplication(e) {
    e.preventDefault()
    if (!editingApplication) return

    const form = e.target
    const applicationData = {
      application_url: form.application_url.value || null,
      application_deadline: form.application_deadline.value || null,
      application_reference: form.application_reference.value || null,
      status: form.status.value,
      notes: form.notes.value || null
    }

    try {
      await updateApplication(editingApplication.id, applicationData)
      toast.success('Application updated successfully')
      setEditingApplication(null)
      loadApplications()
      loadStats()
      if (selectedApplicationId) {
        loadActivityLog(selectedApplicationId)
      }
    } catch (error) {
      toast.error('Failed to update application: ' + error.message)
    }
  }

  // Handle delete application
  async function handleDeleteApplication(id) {
    if (!window.confirm('Are you sure you want to delete this application?')) return

    try {
      await deleteApplication(id)
      toast.success('Application deleted successfully')
      loadApplications()
      loadStats()
      if (selectedApplicationId === id) {
        setSelectedApplicationId(null)
        setActivityLog([])
      }
    } catch (error) {
      toast.error('Failed to delete application: ' + error.message)
    }
  }

  // Handle status change
  async function handleStatusChange(applicationId, newStatus) {
    try {
      await updateApplication(applicationId, { status: newStatus })
      toast.success('Status updated successfully')
      loadApplications()
      if (selectedApplicationId) {
        loadActivityLog(selectedApplicationId)
      }
    } catch (error) {
      toast.error('Failed to update status: ' + error.message)
    }
  }

  // Handle external link click
  function handleExternalLink(application) {
    if (application.application_url) {
      // Record intent to apply
      toast.success('Opening application portal...')
      window.open(application.application_url, '_blank')
    } else {
      toast.error('No application URL available')
    }
  }

  // Get upcoming deadlines
  const upcomingDeadlines = applications.filter(app => {
    if (!app.application_deadline || app.status === 'accepted' || app.status === 'rejected' || app.status === 'withdrawn') return false
    const deadline = new Date(app.application_deadline)
    const today = new Date()
    const diffTime = deadline.getTime() - today.getTime()
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
    return diffDays <= 30 && diffDays >= 0
  }).sort((a, b) => new Date(a.application_deadline) - new Date(b.application_deadline))

  return (
    <div className="space-y-8">
      {/* Page header */}
      <div className="border-b border-stone-300 pb-8">
        <p className="section-label mb-3">{tr('applications')}</p>
        <h1 className="page-title">{tr('application_tracker')}</h1>
        <p className="page-sub">{tr('application_tracker_subtitle')}</p>
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        {/* Stats panel */}
        <div className="lg:col-span-1 space-y-6">
          {stats && (
            <div className="bg-white rounded-xl border border-stone-200 p-6">
              <h2 className="font-serif text-xl font-semibold text-stone-900 mb-4">Overview</h2>
              <div className="grid grid-cols-2 gap-4 mb-6">
                <div className="bg-stone-50 p-4 rounded-lg text-center">
                  <div className="text-3xl font-bold text-ink">{stats.total}</div>
                  <div className="text-xs text-stone-500 uppercase tracking-wider mt-1">Total Applications</div>
                </div>
                <div className="bg-stone-50 p-4 rounded-lg text-center">
                  <div className="text-3xl font-bold text-emerald-600">{stats.accepted}</div>
                  <div className="text-xs text-stone-500 uppercase tracking-wider mt-1">Accepted</div>
                </div>
                <div className="bg-stone-50 p-4 rounded-lg text-center">
                  <div className="text-3xl font-bold text-cyan-600">{stats.submitted}</div>
                  <div className="text-xs text-stone-500 uppercase tracking-wider mt-1">Submitted</div>
                </div>
                <div className="bg-stone-50 p-4 rounded-lg text-center">
                  <div className="text-3xl font-bold text-rose-600">{stats.rejected}</div>
                  <div className="text-xs text-stone-500 uppercase tracking-wider mt-1">Rejected/Withdrawn</div>
                </div>
              </div>

              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-stone-700 mb-2">Upcoming Deadlines</h3>
                {upcomingDeadlines.length === 0 ? (
                  <p className="text-sm text-stone-500">No upcoming deadlines in the next 30 days</p>
                ) : (
                  upcomingDeadlines.slice(0, 5).map(app => (
                    <div key={app.id} className="flex items-center gap-3 p-3 bg-amber-50 rounded-lg border border-amber-100">
                      <Clock size={16} className="text-amber-600 flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-stone-900 truncate" title={app.courses?.course_name}>
                          {app.courses?.course_name}
                        </p>
                        <p className="text-xs text-amber-700 mt-1">
                          Deadline: {new Date(app.application_deadline).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          <div className="bg-white rounded-xl border border-stone-200 p-6">
            <h2 className="font-serif text-xl font-semibold text-stone-900 mb-4">By Status</h2>
            <div className="space-y-2">
              {Object.entries(APPLICATION_STATUSES).map(([key, status]) => (
                <div key={key} className="flex items-center justify-between text-sm">
                  <span className="text-stone-600">{status.label}</span>
                  <span className="font-semibold text-stone-900">{stats?.byStatus?.[key] || 0}</span>
                </div>
              ))}
            </div>
          </div>

          <button
            onClick={() => setShowNewModal(true)}
            className="btn-primary w-full flex items-center justify-center gap-2 py-3"
          >
            <Plus size={18} />
            New Application
          </button>
        </div>

        {/* Applications list */}
        <div className="lg:col-span-2 space-y-6">
          {/* Filters */}
          <div className="bg-white rounded-xl border border-stone-200 p-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" size={18} />
                <input
                  type="text"
                  placeholder="Search applications..."
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  className="input pl-10"
                />
              </div>
              <select
                value={filterStatus}
                onChange={e => setFilterStatus(e.target.value)}
                className="input"
              >
                <option value="">All Statuses</option>
                {STATUS_OPTIONS.map(option => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
              <div className="flex items-center gap-2">
                <span className="text-xs text-stone-500">
                  {filteredApplications.length} application{filteredApplications.length !== 1 ? 's' : ''} found
                </span>
              </div>
            </div>
          </div>

          {/* Applications grid */}
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Spinner size="lg" />
            </div>
          ) : filteredApplications.length === 0 ? (
            <div className="bg-white rounded-xl border border-stone-200 p-12 text-center">
              <FolderOpen size={64} className="mx-auto mb-4 text-stone-300" />
              <h3 className="text-lg font-semibold text-stone-700">No applications found</h3>
              <p className="text-stone-500 mt-2">
                {searchTerm || filterStatus ? 'Try adjusting your filters' : 'Create your first application to get started'}
              </p>
              {!searchTerm && !filterStatus && (
                <button
                  onClick={() => setShowNewModal(true)}
                  className="btn-primary mt-4"
                >
                  Create Application
                </button>
              )}
            </div>
          ) : (
            <div className="grid gap-4">
              {filteredApplications.map(app => (
                <div key={app.id} className={`bg-white rounded-xl border p-5 hover:shadow-md transition-shadow ${selectedApplicationId === app.id ? 'border-ink ring-1 ring-ink/10' : 'border-stone-200'}`}>
                  <div className="flex items-start gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(app.status)}`}>
                          {getStatusLabel(app.status)}
                        </span>
                        {app.application_deadline && (
                          <div className={`flex items-center text-xs px-2 py-0.5 rounded ${
                            new Date(app.application_deadline) < new Date() && !['accepted', 'rejected', 'withdrawn'].includes(app.status)
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-stone-100 text-stone-600'
                          }`}>
                            <Calendar size={12} className="mr-1" />
                            {new Date(app.application_deadline).toLocaleDateString()}
                          </div>
                        )}
                      </div>

                      <h3 className="font-serif text-lg font-semibold text-stone-900 mb-1">
                        {app.courses?.course_name || app.courses_id?.course_name}
                      </h3>
                      <p className="text-stone-600 text-sm mb-2">
                        {app.institutions?.institution_name || app.institution_id?.institution_name}
                      </p>

                      {app.notes && (
                        <div className="flex items-start gap-2 text-sm text-stone-500 mb-3">
                          <span className="font-medium">Notes:</span>
                          <span className="line-clamp-2">{app.notes}</span>
                        </div>
                      )}

                      {app.application_reference && (
                        <div className="flex items-center gap-2 text-xs text-stone-400 mb-3">
                          <span className="font-medium">Ref:</span>
                          <span>{app.application_reference}</span>
                        </div>
                      )}

                      <div className="flex items-center gap-2 mt-3">
                        <select
                          value={app.status}
                          onChange={e => handleStatusChange(app.id, e.target.value)}
                          className="text-xs border border-stone-300 rounded px-2 py-1"
                        >
                          {STATUS_OPTIONS.map(option => (
                            <option key={option.value} value={option.value}>{option.label}</option>
                          ))}
                        </select>

                        <button
                          onClick={() => {
                            setSelectedApplicationId(app.id)
                            setEditingApplication(app)
                          }}
                          className="text-stone-600 hover:text-ink text-xs flex items-center gap-1"
                        >
                          <Edit size={14} />
                          Edit
                        </button>

                        <button
                          onClick={() => handleDeleteApplication(app.id)}
                          className="text-stone-400 hover:text-rose-600 text-xs flex items-center gap-1"
                        >
                          <Trash2 size={14} />
                          Delete
                        </button>

                        {app.application_url && (
                          <button
                            onClick={() => handleExternalLink(app)}
                            className="text-blue-600 hover:text-blue-700 text-xs flex items-center gap-1"
                          >
                            <ExternalLink size={14} />
                            Apply Now
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* New Application Modal */}
      {showNewModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-stone-200 flex items-center justify-between">
              <h2 className="font-serif text-xl font-semibold text-stone-900">New Application</h2>
              <button
                onClick={() => {
                  setShowNewModal(false)
                  setEditingApplication(null)
                }}
                className="text-stone-400 hover:text-stone-600"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <form onSubmit={handleCreateApplication} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Course ID</label>
                  <input
                    type="text"
                    name="course_id"
                    required
                    placeholder="Course UUID"
                    className="input"
                  />
                </div>
                <div>
                  <label className="label">Institution ID</label>
                  <input
                    type="text"
                    name="institution_id"
                    required
                    placeholder="Institution UUID"
                    className="input"
                  />
                </div>
              </div>
              <div>
                <label className="label">Application Year</label>
                <select name="application_year" required className="input">
                  {Array.from({ length: 8 }, (_, i) => new Date().getFullYear() + i).map(year => (
                    <option key={year} value={year}>{year}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Status</label>
                <select name="status" className="input">
                  {STATUS_OPTIONS.map(option => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Application URL</label>
                  <input
                    type="url"
                    name="application_url"
                    placeholder="https://..."
                    className="input"
                  />
                </div>
                <div>
                  <label className="label">Deadline</label>
                  <input
                    type="date"
                    name="application_deadline"
                    className="input"
                  />
                </div>
              </div>
              <div>
                <label className="label">Reference Number</label>
                <input
                  type="text"
                  name="application_reference"
                  placeholder="e.g. APP-12345"
                  className="input"
                />
              </div>
              <div>
                <label className="label">Notes</label>
                <textarea
                  name="notes"
                  rows={3}
                  placeholder="Any additional information..."
                  className="input"
                />
              </div>
              <div className="flex gap-3 pt-4">
                <button type="submit" className="btn-primary flex-1">
                  Create Application
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowNewModal(false)
                    setEditingApplication(null)
                  }}
                  className="btn-secondary"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Application Modal */}
      {editingApplication && !showNewModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-stone-200 flex items-center justify-between">
              <h2 className="font-serif text-xl font-semibold text-stone-900">Edit Application</h2>
              <button
                onClick={() => setEditingApplication(null)}
                className="text-stone-400 hover:text-stone-600"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <form onSubmit={handleUpdateApplication} className="p-6 space-y-4">
              <div>
                <label className="label">Status</label>
                <select name="status" value={editingApplication.status} className="input">
                  {STATUS_OPTIONS.map(option => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Application URL</label>
                  <input
                    type="url"
                    name="application_url"
                    defaultValue={editingApplication.application_url || ''}
                    placeholder="https://..."
                    className="input"
                  />
                </div>
                <div>
                  <label className="label">Deadline</label>
                  <input
                    type="date"
                    name="application_deadline"
                    defaultValue={editingApplication.application_deadline || ''}
                    className="input"
                  />
                </div>
              </div>
              <div>
                <label className="label">Reference Number</label>
                <input
                  type="text"
                  name="application_reference"
                  defaultValue={editingApplication.application_reference || ''}
                  className="input"
                />
              </div>
              <div>
                <label className="label">Notes</label>
                <textarea
                  name="notes"
                  rows={3}
                  defaultValue={editingApplication.notes || ''}
                  className="input"
                />
              </div>
              <div className="flex gap-3 pt-4">
                <button type="submit" className="btn-primary flex-1">
                  Save Changes
                </button>
                <button
                  type="button"
                  onClick={() => setEditingApplication(null)}
                  className="btn-secondary"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Activity Log Modal */}
      {selectedApplicationId && activityLog.length > 0 && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-stone-200 flex items-center justify-between">
              <h2 className="font-serif text-xl font-semibold text-stone-900">Application Timeline</h2>
              <button
                onClick={() => setSelectedApplicationId(null)}
                className="text-stone-400 hover:text-stone-600"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="p-6 space-y-6">
              <div className="border-l-2 border-stone-200 ml-3 space-y-6">
                {activityLog.map((log, index) => (
                  <div key={log.id} className="relative pl-6">
                    {index < activityLog.length - 1 && (
                      <div className="absolute left-[-5px] top-2 w-2 h-2 bg-stone-200 rounded-full" />
                    )}
                    <div className="absolute left-[-11px] top-0 w-4 h-4 bg-ink rounded-full border-4 border-white" />
                    <p className="text-sm text-stone-500">{new Date(log.created_at).toLocaleString()}</p>
                    <h4 className="font-medium text-stone-900 mt-1">{getStatusLabel(log.action === 'status_changed' ? log.new_status : log.action)}</h4>
                    {log.notes && <p className="text-sm text-stone-600 mt-1">{log.notes}</p>}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}