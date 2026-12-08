import { Fragment, useState, useEffect } from 'react'
import {
  Building2, Plus, Search, Edit, Trash2, ShieldCheck, XCircle, Eye,
  MapPin, Globe, Mail, Phone, MoreHorizontal, ChevronDown, ChevronUp
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useAdmin } from '../context/AdminContext'
import { getInstitutions, deleteInstitution, verifyInstitution } from '../lib/adminApi'
import toast from 'react-hot-toast'
import Spinner from '../components/Spinner'
import { useI18n } from '../context/I18nContext'

export default function AdminInstitutions() {
  const { tr } = useI18n()
  const navigate = useNavigate()
  const { is_admin } = useAdmin()
  
  const [institutions, setInstitutions] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterType, setFilterType] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [expandedId, setExpandedId] = useState(null)
  const [page, setPage] = useState(1)
  const [limit] = useState(10)

  useEffect(() => {
    loadInstitutions()
  }, [page, filterType, filterStatus, searchTerm])

  async function loadInstitutions() {
    setLoading(true)
    try {
      const params = {
        search: searchTerm || undefined,
        type: filterType || undefined,
        status: filterStatus || undefined,
        page,
        limit
      }
      
      const data = await getInstitutions(params)
      setInstitutions(data.data)
    } catch (error) {
      toast.error(error.message || 'Failed to load institutions')
    } finally {
      setLoading(false)
    }
  }

  async function handleDelete(id) {
    if (!confirm('Are you sure you want to delete this institution?')) return

    try {
      await deleteInstitution(id)
      toast.success('Institution deleted successfully')
      loadInstitutions()
    } catch (error) {
      toast.error(error.message || 'Failed to delete institution')
    }
  }

  async function handleVerify(id, verified = true) {
    try {
      await verifyInstitution(id, verified)
      toast.success(`Institution ${verified ? 'verified' : 'unverified'} successfully`)
      loadInstitutions()
    } catch (error) {
      toast.error(error.message || 'Failed to update verification status')
    }
  }

  const filteredInstitutions = institutions.filter(inst => {
    const matchesSearch = inst.institution_name?.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesType = !filterType || inst.institution_type === filterType
    const matchesStatus = !filterStatus || inst.verification_status === filterStatus
    return matchesSearch && matchesType && matchesStatus
  })

  const institutionTypes = [
    'Public University', 'Private University', 'Public TVET College',
    'Private College', 'Private Higher Education Institution', 'Other'
  ]

  const statusOptions = ['verified', 'unverified', 'under_review', 'rejected']

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="page-title">{tr('institutions')}</h2>
          <p className="page-sub">Manage South African educational institutions</p>
        </div>
        {is_admin && (
          <button
            onClick={() => navigate('/admin/institutions/add')}
            className="btn-primary flex items-center gap-2"
          >
            <Plus size={18} />
            Add Institution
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
              placeholder="Search institutions..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="input pl-10"
            />
          </div>
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="input"
          >
            <option value="">All Types</option>
            {institutionTypes.map(type => (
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
          <div className="flex items-center gap-2">
            <span className="text-xs text-stone-500">
              {filteredInstitutions.length} institutions found
            </span>
          </div>
        </div>
      </div>

      {/* Institutions Table */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Spinner size="lg" />
        </div>
      ) : filteredInstitutions.length === 0 ? (
        <div className="text-center py-12">
          <Building2 size={48} className="mx-auto mb-4 text-stone-400" />
          <h3 className="text-lg font-semibold text-stone-700">No institutions found</h3>
          <p className="text-stone-500 mt-2">Try adjusting your filters or add a new institution</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-stone-200 overflow-hidden">
          <table className="w-full">
            <thead className="bg-stone-50 border-b border-stone-200">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-semibold text-stone-500 uppercase tracking-wider">Institution</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-stone-500 uppercase tracking-wider">Type</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-stone-500 uppercase tracking-wider">Province</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-stone-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-4 text-right text-xs font-semibold text-stone-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200">
              {filteredInstitutions.map((inst) => (
                <Fragment key={inst.id}>
                  <tr className="hover:bg-stone-50">
                    <td className="px-6 py-4">
                      <div className="flex items-start gap-3">
                        <div className="flex-shrink-0 w-12 h-12 bg-stone-100 rounded-lg flex items-center justify-center">
                          <Building2 size={24} className="text-stone-500" />
                        </div>
                        <div>
                          <p className="font-semibold text-stone-900">{inst.institution_name}</p>
                          {expandedId === inst.id && (
                            <div className="mt-2 text-xs text-stone-500 space-y-1">
                              {inst.city && <p>City: {inst.city}</p>}
                              {inst.contact_email && <p>Email: {inst.contact_email}</p>}
                              {inst.official_website && (
                                <a href={inst.official_website} target="_blank" rel="noopener noreferrer" className="text-ink hover:underline">
                                  Website: {inst.official_website}
                                </a>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium
                        ${inst.institution_type.includes('Public') ? 'bg-blue-100 text-blue-800' : 'bg-purple-100 text-purple-800'}`}>
                        {inst.institution_type}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-stone-600">
                      {inst.province || '-'}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium
                        ${inst.verification_status === 'verified' ? 'bg-emerald-100 text-emerald-800' :
                          inst.verification_status === 'unverified' ? 'bg-stone-200 text-stone-800' :
                          'bg-amber-100 text-amber-800'}`}>
                        {inst.verification_status.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => navigate(`/admin/institutions/${inst.id}/edit`)}
                          className="p-2 text-stone-500 hover:text-ink rounded-lg hover:bg-stone-100 transition-colors"
                          title="Edit"
                        >
                          <Edit size={16} />
                        </button>
                        <button
                          onClick={() => setExpandedId(expandedId === inst.id ? null : inst.id)}
                          className="p-2 text-stone-500 hover:text-ink rounded-lg hover:bg-stone-100 transition-colors"
                          title="View Details"
                        >
                          {expandedId === inst.id ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                        </button>
                        {is_admin && (
                          <>
                            <button
                              onClick={() => handleVerify(inst.id, inst.verification_status !== 'verified')}
                              className="p-2 text-stone-500 hover:text-emerald-600 rounded-lg hover:bg-emerald-50 transition-colors"
                              title={inst.verification_status === 'verified' ? 'Unverify' : 'Verify'}
                            >
                              {inst.verification_status === 'verified' ? <XCircle size={16} /> : <ShieldCheck size={16} />}
                            </button>
                            <button
                              onClick={() => handleDelete(inst.id)}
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
                  {/* Expanded row */}
                  {expandedId === inst.id && (
                    <tr className="bg-stone-50">
                      <td colSpan="5" className="px-6 py-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                          <div>
                            <h4 className="font-semibold text-stone-700 mb-2">Contact Information</h4>
                            <div className="space-y-1">
                              {inst.contact_email && <p>Email: {inst.contact_email}</p>}
                              {inst.contact_number && <p>Phone: {inst.contact_number}</p>}
                              {inst.official_website && (
                                <p>
                                  <a href={inst.official_website} target="_blank" rel="noopener noreferrer" className="text-ink hover:underline break-all">
                                    {inst.official_website}
                                  </a>
                                </p>
                              )}
                              {inst.general_application_url && (
                                <p>
                                  <a href={inst.general_application_url} target="_blank" rel="noopener noreferrer" className="text-ink hover:underline break-all">
                                    Application: {inst.general_application_url}
                                  </a>
                                </p>
                              )}
                            </div>
                          </div>
                          <div>
                            <h4 className="font-semibold text-stone-700 mb-2">Additional Information</h4>
                            <div className="space-y-1">
                              {inst.accreditation_information && (
                                <p><strong>Accreditation:</strong> {inst.accreditation_information}</p>
                              )}
                              {inst.description && (
                                <p className="mt-2 text-stone-600">{inst.description}</p>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination */}
      <div className="flex items-center justify-between">
        <div className="text-sm text-stone-500">
          Showing {filteredInstitutions.length} of {filteredInstitutions.length} institutions
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setPage(p => Math.max(1, p - 1))}
            disabled={page === 1}
            className="px-4 py-2 text-sm border border-stone-300 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-stone-50"
          >
            Previous
          </button>
          <button
            onClick={() => setPage(p => p + 1)}
            disabled={filteredInstitutions.length < limit}
            className="px-4 py-2 text-sm border border-stone-300 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-stone-50"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  )
}
