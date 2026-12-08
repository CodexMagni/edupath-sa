import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  Building2, Search, MapPin, Globe, Filter, ChevronRight, Award,
  CheckCircle, AlertCircle, BookOpen, ChevronDown, ChevronUp, Clock
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { getInstitutions, getInstitutionTypes, getProvinces } from '../lib/courseCatalogApi'
import toast from 'react-hot-toast'
import Spinner from '../components/Spinner'
import { useI18n } from '../context/I18nContext'

export default function InstitutionDirectory() {
  const { tr } = useI18n()
  const navigate = useNavigate()
  
  const [institutions, setInstitutions] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterType, setFilterType] = useState('')
  const [filterProvince, setFilterProvince] = useState('')
  const [page, setPage] = useState(1)
  const [limit] = useState(20)

  useEffect(() => {
    loadInstitutions()
  }, [page, filterType, filterProvince, searchTerm])

  async function loadInstitutions() {
    setLoading(true)
    try {
      const params = {
        search: searchTerm || undefined,
        type: filterType || undefined,
        province: filterProvince || undefined,
        page,
        limit
      }
      
      const data = await getInstitutions(params)
      setInstitutions(data.data)
    } catch (error) {
      toast.error('Failed to load institutions: ' + error.message)
    } finally {
      setLoading(false)
    }
  }

  const institutionTypes = getInstitutionTypes()
  const provinces = getProvinces()

  const filteredInstitutions = institutions

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b border-stone-300 pb-6">
        <h1 className="page-title">{tr('institutions')}</h1>
        <p className="page-sub">Find South African educational institutions</p>
      </div>

      {/* Search & Filters */}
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
              <option key={type.value} value={type.value}>{type.label}</option>
            ))}
          </select>
          <select
            value={filterProvince}
            onChange={(e) => setFilterProvince(e.target.value)}
            className="input"
          >
            <option value="">All Provinces</option>
            {provinces.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
          <div className="flex items-center gap-2">
            <span className="text-xs text-stone-500">
              {filteredInstitutions.length} institution{filteredInstitutions.length !== 1 ? 's' : ''} found
            </span>
          </div>
        </div>
      </div>

      {/* Institutions Grid */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Spinner size="lg" />
        </div>
      ) : filteredInstitutions.length === 0 ? (
        <div className="text-center py-16">
          <Building2 size={48} className="mx-auto mb-4 text-stone-400" />
          <h3 className="text-lg font-semibold text-stone-700">No institutions found</h3>
          <p className="text-stone-500 mt-2">Try adjusting your filters or search terms</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredInstitutions.map((inst) => (
            <div key={inst.id} className="bg-white rounded-xl border border-stone-200 overflow-hidden hover:shadow-lg transition-shadow">
              <div className="p-5">
                <div className="flex items-start gap-4 mb-4">
                  <div className="w-14 h-14 bg-gradient-to-br from-ink to-stone-800 rounded-lg flex items-center justify-center flex-shrink-0">
                    <Building2 size={32} className="text-white" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-serif text-xl font-semibold text-stone-900 truncate" title={inst.institution_name}>
                      {inst.institution_name}
                    </h3>
                    <div className="flex items-center gap-2 mt-1">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium
                        ${inst.institution_type.includes('Public') ? 'bg-blue-100 text-blue-800' : 'bg-purple-100 text-purple-800'}`}>
                        {inst.institution_type}
                      </span>
                      {inst.province && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-stone-100 text-stone-600">
                          <MapPin size={12} className="mr-1" /> {inst.province}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="space-y-2 mb-4">
                  {inst.city && (
                    <div className="flex items-center text-sm text-stone-600">
                      <MapPin size={16} className="mr-2 text-stone-400 flex-shrink-0" />
                      {inst.city}
                    </div>
                  )}
                  {inst.campuses && inst.campuses.length > 0 && (
                    <div className="flex items-center text-sm text-stone-600">
                      <ChevronDown size={16} className="mr-2 text-stone-400 flex-shrink-0" />
                      {inst.campuses.length} campus{inst.campuses.length !== 1 ? 'es' : ''}
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between mt-4 pt-4 border-t border-stone-100">
                  <div className="flex items-center gap-2">
                    <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-semibold
                      ${inst.verification_status === 'verified' ? 'bg-emerald-100 text-emerald-700' : 'bg-stone-200 text-stone-600'}`}>
                      {inst.verification_status === 'verified' && <CheckCircle size={14} className="mr-1" />}
                      {inst.verification_status === 'unverified' && <AlertCircle size={14} className="mr-1" />}
                      {inst.verification_status.replace('_', ' ')}
                    </span>
                  </div>
                  <Link
                    to={`/institutions/${inst.id}`}
                    className="btn-secondary text-xs py-1.5 px-3 flex items-center gap-1.5"
                  >
                    View Details <ChevronRight size={14} />
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {filteredInstitutions.length > 0 && (
        <div className="flex items-center justify-center gap-2 mt-8">
          <button
            onClick={() => setPage(p => Math.max(1, p - 1))}
            disabled={page === 1}
            className="px-4 py-2 text-sm border border-stone-300 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-stone-50"
          >
            Previous
          </button>
          <span className="text-sm text-stone-500">
            Page {page} of {Math.ceil(filteredInstitutions.length / limit) || 1}
          </span>
          <button
            onClick={() => setPage(p => p + 1)}
            disabled={filteredInstitutions.length < limit}
            className="px-4 py-2 text-sm border border-stone-300 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-stone-50"
          >
            Next
          </button>
        </div>
      )}
    </div>
  )
}
