import { useState, useEffect } from 'react'
import { Search, Bookmark, ExternalLink, Calendar, CheckCircle, Sparkles } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { getFundingOpportunities, getSavedFunding, saveFunding, unsaveFunding } from '../lib/fundingApi'
import toast from 'react-hot-toast'
import Spinner from '../components/Spinner'
import { useI18n } from '../context/I18nContext'

// application_status is worked out in SQL from the opening and closing dates.
const STATUS_BADGE = {
  open: { label: 'Open', className: 'bg-emerald-100 text-emerald-800' },
  closing_soon: { label: 'Closing soon', className: 'bg-amber-100 text-amber-800' },
  closed: { label: 'Closed', className: 'bg-stone-200 text-stone-700' },
  not_open_yet: { label: 'Not open yet', className: 'bg-blue-100 text-blue-800' },
  unknown: { label: 'Dates not confirmed', className: 'bg-stone-100 text-stone-600' },
}

function lastCheckedDate(item) {
  const value = item.last_checked_at || item.last_verified
  return value ? new Date(value).toLocaleDateString() : null
}

// Words from the learner's profile, used to find funding for their study fields (no AI).
function profileWords(profile) {
  const text = [profile?.study_fields, profile?.career_interests, profile?.career_goals]
    .flat()
    .filter(value => typeof value === 'string')
    .join(' ')
    .toLowerCase()
  return [...new Set(text.split(/[^a-z]+/).filter(word => word.length >= 4))]
}

function matchesProfile(item, words) {
  const fields = (Array.isArray(item.study_fields) ? item.study_fields : [item.study_fields])
    .filter(Boolean)
    .join(' ')
    .toLowerCase()
  return words.some(word => fields.includes(word))
}

const PROVIDERS = [
  { value: 'NSFAS', label: 'NSFAS' },
  { value: 'Department of Higher Education', label: 'Department of Higher Education' },
  { value: 'National Student Financial Aid Scheme', label: 'National Student Financial Aid Scheme' },
  { value: 'Corporate', label: 'Corporate Bursary' },
  { value: 'University', label: 'University Bursary' },
  { value: 'Private', label: 'Private Scholarship' },
]

const QUALIFICATIONS = [
  { value: 'Certificate', label: 'Certificate' },
  { value: 'Diploma', label: 'Diploma' },
  { value: 'Degree', label: 'Degree (Bachelor)' },
  { value: "Master's", label: "Master's Degree" },
  { value: 'Doctoral', label: 'Doctoral Degree' },
]

const STUDY_FIELDS = [
  'Engineering', 'Computer Science', 'Business', 'Health Sciences',
  'Education', 'Law', 'Arts', 'Science', 'Agriculture', 'Other'
]

const PROVINCES = [
  'Eastern Cape', 'Free State', 'Gauteng', 'KwaZulu-Natal', 'Limpopo',
  'Mpumalanga', 'North West', 'Northern Cape', 'Western Cape'
]

export default function FundingDirectory() {
  const { user, profile } = useAuth()
  const { tr } = useI18n()
  const [funding, setFunding] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterProvider, setFilterProvider] = useState('')
  const [filterCategory, setFilterCategory] = useState('')
  const [filterProvince, setFilterProvince] = useState('')
  const [filterQualification, setFilterQualification] = useState('')
  const [showSavedOnly, setShowSavedOnly] = useState(false)
  const [showProfileMatches, setShowProfileMatches] = useState(false)
  const [savedIds, setSavedIds] = useState(() => new Set())

  useEffect(() => {
    if (user) {
      loadFunding()
    }
  }, [user, filterProvider, filterCategory, filterProvince, filterQualification, searchTerm, showSavedOnly])

  async function loadFunding() {
    setLoading(true)
    try {
      const params = {
        search: searchTerm || undefined,
        provider: filterProvider || undefined,
        category: filterCategory || undefined,
        province: filterProvince || undefined,
        qualification: filterQualification || undefined,
      }
      const [data, saved] = await Promise.all([
        getFundingOpportunities(params),
        getSavedFunding().catch(() => ({ data: [] })),
      ])
      setFunding(data.data)
      setSavedIds(new Set(saved.data.map(item => item.funding_id)))
    } catch (error) {
      toast.error('Failed to load funding: ' + error.message)
    } finally {
      setLoading(false)
    }
  }

  async function handleSaveFunding(fundingId) {
    try {
      await saveFunding(fundingId)
      toast.success('Saved to your funding list')
      loadFunding()
    } catch (error) {
      toast.error(error.message)
    }
  }

  async function handleUnsaveFunding(fundingId) {
    try {
      await unsaveFunding(fundingId)
      toast.success('Removed from your funding list')
      loadFunding()
    } catch (error) {
      toast.error(error.message)
    }
  }

  const words = profileWords(profile)
  const filteredFunding = funding.filter(item => {
    if (showSavedOnly && !savedIds.has(item.id)) return false
    if (showProfileMatches && !matchesProfile(item, words)) return false
    return true
  })

  const upcomingDeadlines = funding.filter(f => {
    if (!f.closing_date) return false
    const deadline = new Date(f.closing_date)
    const today = new Date()
    const diffTime = deadline.getTime() - today.getTime()
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
    return diffDays <= 30 && diffDays >= 0
  }).sort((a, b) => new Date(a.closing_date) - new Date(b.closing_date))

  return (
    <div className="space-y-8">
      {/* Page header */}
      <div className="border-b border-stone-300 pb-8">
        <p className="section-label mb-3">{tr('funding')}</p>
        <h1 className="page-title">{tr('funding_directory')}</h1>
        <p className="page-sub">{tr('funding_directory_subtitle')}</p>
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        {/* Filters panel */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-white rounded-xl border border-stone-200 p-6">
            <h2 className="font-serif text-xl font-semibold text-stone-900 mb-4">Filters</h2>
            
            <div className="space-y-4">
              <div>
                <label className="label">Search</label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" size={18} />
                  <input
                    type="text"
                    placeholder="Search funding..."
                    value={searchTerm}
                    onChange={e => setSearchTerm(e.target.value)}
                    className="input pl-10"
                  />
                </div>
              </div>

              <div>
                <label className="label">Provider</label>
                <select
                  value={filterProvider}
                  onChange={e => setFilterProvider(e.target.value)}
                  className="input"
                >
                  <option value="">All Providers</option>
                  {PROVIDERS.map(p => (
                    <option key={p.value} value={p.value}>{p.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="label">Study Field</label>
                <select
                  value={filterCategory}
                  onChange={e => setFilterCategory(e.target.value)}
                  className="input"
                >
                  <option value="">All Fields</option>
                  {STUDY_FIELDS.map(f => (
                    <option key={f} value={f}>{f}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="label">Province</label>
                <select
                  value={filterProvince}
                  onChange={e => setFilterProvince(e.target.value)}
                  className="input"
                >
                  <option value="">All Provinces</option>
                  {PROVINCES.map(p => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="label">Qualification</label>
                <select
                  value={filterQualification}
                  onChange={e => setFilterQualification(e.target.value)}
                  className="input"
                >
                  <option value="">All Qualifications</option>
                  {QUALIFICATIONS.map(q => (
                    <option key={q.value} value={q.value}>{q.label}</option>
                  ))}
                </select>
              </div>

              <button
                onClick={() => setShowSavedOnly(!showSavedOnly)}
                className={`w-full py-2.5 rounded-lg text-sm font-medium flex items-center justify-center gap-2 transition-colors ${
                  showSavedOnly
                    ? 'bg-blue-50 text-blue-700 border border-blue-200'
                    : 'bg-stone-100 text-stone-600 border border-stone-200 hover:bg-stone-200'
                }`}
              >
                <Bookmark size={16} />
                {showSavedOnly ? 'Show All' : 'Show Saved Only'}
              </button>
            </div>
          </div>

          {/* Funding for the learner's study fields (no AI) */}
          <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl border border-blue-100 p-6">
            <h3 className="font-serif text-lg font-semibold text-indigo-900 mb-2">Funding for your fields</h3>
            <p className="text-sm text-indigo-800 mb-4">
              Shows funding whose study fields match the fields and interests in your profile.
            </p>
            <button
              onClick={() => setShowProfileMatches(current => !current)}
              disabled={!words.length}
              className="btn-primary w-full flex items-center justify-center gap-2"
            >
              <Sparkles size={18} />
              {showProfileMatches ? 'Show all funding' : 'Show matches'}
            </button>
            {!words.length && (
              <p className="text-xs text-indigo-800 mt-3">Add study fields or interests to your profile first.</p>
            )}
          </div>
        </div>

        {/* Funding list */}
        <div className="lg:col-span-2 space-y-6">
          {/* Stats */}
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <div className="bg-white rounded-xl border border-stone-200 p-4 text-center">
              <div className="text-2xl font-bold text-ink">{funding.length}</div>
              <div className="text-xs text-stone-500 uppercase tracking-wider mt-1">Opportunities</div>
            </div>
            <div className="bg-white rounded-xl border border-stone-200 p-4 text-center">
              <div className="text-2xl font-bold text-emerald-600">{upcomingDeadlines.length}</div>
              <div className="text-xs text-stone-500 uppercase tracking-wider mt-1">Deadlines Soon</div>
            </div>
            <div className="bg-white rounded-xl border border-stone-200 p-4 text-center">
              <div className="text-2xl font-bold text-blue-600">{savedIds.size}</div>
              <div className="text-xs text-stone-500 uppercase tracking-wider mt-1">Saved</div>
            </div>
          </div>

          {/* Upcoming deadlines */}
          {upcomingDeadlines.length > 0 && (
            <div className="bg-amber-50 border border-amber-100 rounded-xl p-6">
              <h3 className="font-semibold text-amber-900 mb-3">Deadlines in the next 30 days</h3>
              <div className="space-y-3">
                {upcomingDeadlines.slice(0, 5).map(f => (
                  <div key={f.id} className="flex items-center gap-3 p-3 bg-white rounded-lg border border-amber-100">
                    <Calendar className="text-amber-600 flex-shrink-0" size={16} />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-stone-900 truncate">{f.opportunity_name}</p>
                      <p className="text-xs text-amber-700">
                        Deadline: {new Date(f.closing_date).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Funding grid */}
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Spinner size="lg" />
            </div>
          ) : filteredFunding.length === 0 ? (
            <div className="bg-white rounded-xl border border-stone-200 p-12 text-center">
              <Search size={64} className="mx-auto mb-4 text-stone-300" />
              <h3 className="text-lg font-semibold text-stone-700">No funding opportunities found</h3>
              <p className="text-stone-500 mt-2">Try adjusting your filters or search terms</p>
            </div>
          ) : (
            <div className="grid gap-4">
              {filteredFunding.map(f => (
                <div key={f.id} className="bg-white rounded-xl border border-stone-200 overflow-hidden hover:shadow-lg transition-shadow">
                  <div className="p-6">
                    <div className="flex items-start gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-stone-100 text-stone-700">
                            {f.provider}
                          </span>
                          {STATUS_BADGE[f.application_status] && (
                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${STATUS_BADGE[f.application_status].className}`}>
                              {STATUS_BADGE[f.application_status].label}
                            </span>
                          )}
                          {f.verification_status === 'verified' && (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800">
                              <CheckCircle size={12} className="mr-1" />
                              Verified
                            </span>
                          )}
                        </div>
                        <h3 className="font-serif text-lg font-semibold text-stone-900 mb-2">
                          {f.opportunity_name}
                        </h3>
                        {f.description && (
                          <p className="text-stone-600 text-sm mb-3 line-clamp-2">{f.description}</p>
                        )}
                        <div className="flex items-center gap-4 text-sm text-stone-500">
                          {f.closing_date && (
                            <div className="flex items-center">
                              <Calendar size={14} className="mr-1 text-stone-400" />
                              {new Date(f.closing_date).toLocaleDateString()}
                            </div>
                          )}
                          {lastCheckedDate(f) && (
                            <div className="text-xs">Last checked {lastCheckedDate(f)}</div>
                          )}
                          {f.max_funding_amount && (
                            <div className="flex items-center">
                              <span className="font-medium text-stone-700">
                                R{new Intl.NumberFormat().format(f.max_funding_amount)}
                              </span>
                              <span className="mx-1">/</span>
                              year
                            </div>
                          )}
                        </div>
                        <div className="flex items-center gap-3 mt-4 pt-4 border-t border-stone-100">
                          <a
                            href={f.official_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn-secondary text-xs py-2 px-4 flex items-center gap-1.5"
                          >
                            <ExternalLink size={14} />
                            Apply Now
                          </a>
                          <button
                            onClick={() => {
                              if (savedIds.has(f.id)) {
                                handleUnsaveFunding(f.id)
                              } else {
                                handleSaveFunding(f.id)
                              }
                            }}
                            className={`text-stone-500 hover:text-ink text-sm flex items-center gap-1.5 ${
                              savedIds.has(f.id) ? 'text-blue-600' : ''
                            }`}
                          >
                            <Bookmark size={16} />
                            {savedIds.has(f.id) ? 'Saved' : 'Save'}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

    </div>
  )
}
