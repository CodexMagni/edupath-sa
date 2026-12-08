import { useState, useEffect } from 'react'
import { Calculator, Save, Trash2, RefreshCw } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { getCostPlans, createCostPlan, updateCostPlan, deleteCostPlan, calculateTotal, calculateMonthlyTotal, formatCurrency } from '../lib/costPlanApi'
import { getFundingOpportunities } from '../lib/fundingApi'
import toast from 'react-hot-toast'
import { useI18n } from '../context/I18nContext'

export default function CostCalculator() {
  const { user, profile } = useAuth()
  const { tr } = useI18n()
  const [costPlans, setCostPlans] = useState([])
  const [currentCostPlan, setCurrentCostPlan] = useState({
    label: 'My Budget',
    institution: '',
    tuition: 0,
    registration: 0,
    accommodation: 0,
    transport: 0,
    food: 0,
    books: 0,
    internet: 0,
    other: 0
  })
  const [fundingAmount, setFundingAmount] = useState(0)
  const [editingPlanId, setEditingPlanId] = useState(null)

  useEffect(() => {
    if (user) {
      loadCostPlans()
    }
  }, [user])

  async function loadCostPlans() {
    try {
      const data = await getCostPlans()
      setCostPlans(data)
      if (data.length > 0) {
        setCurrentCostPlan(data[0])
      }
    } catch (error) {
      toast.error('Failed to load cost plans: ' + error.message)
    }
  }

  const totalAnnual = calculateTotal(currentCostPlan)
  const totalMonthly = calculateMonthlyTotal(currentCostPlan)
  const fundingGap = totalAnnual - fundingAmount
  const fundingGapPercentage = totalAnnual > 0 ? ((fundingGap / totalAnnual) * 100).toFixed(1) : 0

  function handleInputChange(e) {
    const { name, value } = e.target
    const numValue = value ? parseFloat(value) : 0
    setCurrentCostPlan(prev => ({ ...prev, [name]: numValue }))
  }

  async function handleSave() {
    if (!user) {
      toast.error('Please sign in to save your budget')
      return
    }

    try {
      if (editingPlanId) {
        const updated = await updateCostPlan(editingPlanId, currentCostPlan)
        setCostPlans(prev => prev.map(p => p.id === editingPlanId ? updated : p))
        toast.success('Budget updated')
      } else {
        const created = await createCostPlan(currentCostPlan)
        setCostPlans(prev => [created, ...prev])
        toast.success('Budget saved')
      }
      setEditingPlanId(editingPlanId || created.id)
    } catch (error) {
      toast.error('Failed to save budget: ' + error.message)
    }
  }

  async function handleDelete(id) {
    if (!window.confirm('Delete this budget plan?')) return
    try {
      await deleteCostPlan(id)
      setCostPlans(prev => prev.filter(p => p.id !== id))
      toast.success('Budget deleted')
      setCurrentCostPlan({
        label: 'My Budget',
        institution: '',
        tuition: 0,
        registration: 0,
        accommodation: 0,
        transport: 0,
        food: 0,
        books: 0,
        internet: 0,
        other: 0
      })
      setEditingPlanId(null)
    } catch (error) {
      toast.error('Failed to delete budget: ' + error.message)
    }
  }

  function loadCostPlan(plan) {
    setCurrentCostPlan({
      label: plan.label || 'My Budget',
      institution: plan.institution || '',
      tuition: plan.tuition || 0,
      registration: plan.registration || 0,
      accommodation: plan.accommodation || 0,
      transport: plan.transport || 0,
      food: plan.food || 0,
      books: plan.books || 0,
      internet: plan.internet || 0,
      other: plan.other || 0
    })
    setEditingPlanId(plan.id)
  }

  return (
    <div className="space-y-8">
      {/* Page header */}
      <div className="border-b border-stone-300 pb-8">
        <p className="section-label mb-3">{tr('costs')}</p>
        <h1 className="page-title">{tr('cost_calculator')}</h1>
        <p className="page-sub">{tr('cost_calculator_subtitle')}</p>
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        {/* Cost input form */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-xl border border-stone-200 p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-serif text-xl font-semibold text-stone-900">Study Cost Breakdown</h2>
              {editingPlanId && (
                <button
                  onClick={() => setEditingPlanId(null)}
                  className="text-xs text-stone-500 hover:text-stone-700"
                >
                  Start new plan
                </button>
              )}
            </div>

            <div className="space-y-6">
              <div>
                <label className="label">Institution (optional)</label>
                <input
                  type="text"
                  name="institution"
                  value={currentCostPlan.institution}
                  onChange={handleInputChange}
                  placeholder="e.g. University of Cape Town"
                  className="input"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-stone-50 p-4 rounded-lg">
                  <label className="label text-sm uppercase tracking-wider text-stone-600">Tuition</label>
                  <div className="mt-2 relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-500">R</span>
                    <input
                      type="number"
                      name="tuition"
                      value={currentCostPlan.tuition || ''}
                      onChange={handleInputChange}
                      placeholder="0"
                      className="input pl-8"
                    />
                  </div>
                  <p className="text-xs text-stone-500 mt-1">Annual tuition fees</p>
                </div>

                <div className="bg-stone-50 p-4 rounded-lg">
                  <label className="label text-sm uppercase tracking-wider text-stone-600">Registration</label>
                  <div className="mt-2 relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-500">R</span>
                    <input
                      type="number"
                      name="registration"
                      value={currentCostPlan.registration || ''}
                      onChange={handleInputChange}
                      placeholder="0"
                      className="input pl-8"
                    />
                  </div>
                  <p className="text-xs text-stone-500 mt-1">One-time registration fee</p>
                </div>

                <div className="bg-stone-50 p-4 rounded-lg">
                  <label className="label text-sm uppercase tracking-wider text-stone-600">Accommodation</label>
                  <div className="mt-2 relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-500">R</span>
                    <input
                      type="number"
                      name="accommodation"
                      value={currentCostPlan.accommodation || ''}
                      onChange={handleInputChange}
                      placeholder="0"
                      className="input pl-8"
                    />
                  </div>
                  <p className="text-xs text-stone-500 mt-1">Monthly accommodation cost</p>
                </div>

                <div className="bg-stone-50 p-4 rounded-lg">
                  <label className="label text-sm uppercase tracking-wider text-stone-600">Transport</label>
                  <div className="mt-2 relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-500">R</span>
                    <input
                      type="number"
                      name="transport"
                      value={currentCostPlan.transport || ''}
                      onChange={handleInputChange}
                      placeholder="0"
                      className="input pl-8"
                    />
                  </div>
                  <p className="text-xs text-stone-500 mt-1">Monthly transport cost</p>
                </div>

                <div className="bg-stone-50 p-4 rounded-lg">
                  <label className="label text-sm uppercase tracking-wider text-stone-600">Food</label>
                  <div className="mt-2 relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-500">R</span>
                    <input
                      type="number"
                      name="food"
                      value={currentCostPlan.food || ''}
                      onChange={handleInputChange}
                      placeholder="0"
                      className="input pl-8"
                    />
                  </div>
                  <p className="text-xs text-stone-500 mt-1">Monthly food cost</p>
                </div>

                <div className="bg-stone-50 p-4 rounded-lg">
                  <label className="label text-sm uppercase tracking-wider text-stone-600">Books</label>
                  <div className="mt-2 relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-500">R</span>
                    <input
                      type="number"
                      name="books"
                      value={currentCostPlan.books || ''}
                      onChange={handleInputChange}
                      placeholder="0"
                      className="input pl-8"
                    />
                  </div>
                  <p className="text-xs text-stone-500 mt-1">Annual books and supplies</p>
                </div>

                <div className="bg-stone-50 p-4 rounded-lg">
                  <label className="label text-sm uppercase tracking-wider text-stone-600">Internet</label>
                  <div className="mt-2 relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-500">R</span>
                    <input
                      type="number"
                      name="internet"
                      value={currentCostPlan.internet || ''}
                      onChange={handleInputChange}
                      placeholder="0"
                      className="input pl-8"
                    />
                  </div>
                  <p className="text-xs text-stone-500 mt-1">Monthly internet/data</p>
                </div>

                <div className="bg-stone-50 p-4 rounded-lg">
                  <label className="label text-sm uppercase tracking-wider text-stone-600">Other</label>
                  <div className="mt-2 relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-500">R</span>
                    <input
                      type="number"
                      name="other"
                      value={currentCostPlan.other || ''}
                      onChange={handleInputChange}
                      placeholder="0"
                      className="input pl-8"
                    />
                  </div>
                  <p className="text-xs text-stone-500 mt-1">Other monthly expenses</p>
                </div>
              </div>

              <div className="pt-6 border-t border-stone-200">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="font-semibold text-stone-900">Available Funding (optional)</h3>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-500">R</span>
                    <input
                      type="number"
                      value={fundingAmount || ''}
                      onChange={e => setFundingAmount(e.target.value ? parseFloat(e.target.value) : 0)}
                      placeholder="0"
                      className="input w-32 pl-8"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 mb-6">
                  <div className="bg-stone-100 p-4 rounded-lg text-center">
                    <div className="text-sm text-stone-500 uppercase tracking-wider">Annual Total</div>
                    <div className="text-2xl font-bold text-ink mt-1">{formatCurrency(totalAnnual)}</div>
                  </div>
                  <div className="bg-stone-100 p-4 rounded-lg text-center">
                    <div className="text-sm text-stone-500 uppercase tracking-wider">Monthly Total</div>
                    <div className="text-2xl font-bold text-ink mt-1">{formatCurrency(totalMonthly)}</div>
                  </div>
                </div>

                {fundingAmount > 0 && (
                  <div className={`p-4 rounded-lg ${fundingGap <= 0 ? 'bg-emerald-50 border border-emerald-200' : 'bg-amber-50 border border-amber-200'}`}>
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-medium text-stone-700">
                        Funding Gap: {fundingGap <= 0 ? 'Fully Funded' : `${Math.abs(fundingGapPercentage)}% unfunded`}
                      </span>
                      <span className={`text-lg font-bold ${fundingGap <= 0 ? 'text-emerald-700' : 'text-amber-700'}`}>
                        {formatCurrency(fundingGap)}
                      </span>
                    </div>
                    <div className="w-full bg-stone-200 rounded-full h-2">
                      <div
                        className={`h-2 rounded-full ${fundingGap <= 0 ? 'bg-emerald-500' : 'bg-amber-500'}`}
                        style={{ width: `${Math.min(100, fundingGapPercentage)}%` }}
                      />
                    </div>
                    <div className="text-xs text-stone-500 mt-1">
                      {fundingGap <= 0
                        ? 'Your funding covers all costs!'
                        : `You need to find ${formatCurrency(fundingGap)} more for this year.`}
                    </div>
                  </div>
                )}

                <div className="flex gap-3">
                  <button
                    onClick={handleSave}
                    className="btn-primary flex-1 flex items-center justify-center gap-2"
                  >
                    <Save size={18} />
                    {editingPlanId ? 'Update Budget' : 'Save Budget'}
                  </button>
                  {editingPlanId && (
                    <button
                      onClick={() => setEditingPlanId(null)}
                      className="btn-secondary flex items-center justify-center gap-2"
                    >
                      <RefreshCw size={16} />
                      New
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Saved plans */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-white rounded-xl border border-stone-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-serif text-xl font-semibold text-stone-900">Saved Plans</h2>
              {costPlans.length > 0 && (
                <button
                  onClick={() => setCurrentCostPlan({
                    label: 'My Budget',
                    institution: '',
                    tuition: 0,
                    registration: 0,
                    accommodation: 0,
                    transport: 0,
                    food: 0,
                    books: 0,
                    internet: 0,
                    other: 0
                  })}
                  className="text-xs text-ink hover:underline"
                >
                  Clear
                </button>
              )}
            </div>

            {costPlans.length === 0 ? (
              <p className="text-stone-500 text-sm">No saved budget plans yet.</p>
            ) : (
              <div className="space-y-3">
                {costPlans.map(plan => (
                  <div
                    key={plan.id}
                    className={`p-4 rounded-lg border cursor-pointer transition-colors ${
                      editingPlanId === plan.id
                        ? 'bg-blue-50 border-blue-200'
                        : 'bg-stone-50 border-stone-200 hover:border-stone-300'
                    }`}
                    onClick={() => loadCostPlan(plan)}
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="font-medium text-stone-900">{plan.label}</h3>
                        {plan.institution && (
                          <p className="text-xs text-stone-500">{plan.institution}</p>
                        )}
                        <p className="text-sm text-stone-600 mt-2">
                          {formatCurrency(plan.total_annual)} / year
                        </p>
                      </div>
                      <button
                        onClick={e => {
                          e.stopPropagation()
                          handleDelete(plan.id)
                        }}
                        className="text-stone-400 hover:text-rose-600"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}