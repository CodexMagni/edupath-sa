// src/lib/costPlanApi.js
// Study cost calculator API
import { supabase } from './supabase'

// ============================================================
// COST PLANS API
// ============================================================

export async function getCostPlans() {
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) throw new Error('Not authenticated')

  const { data, error } = await supabase
    .from('cost_plans')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })

  if (error) throw error
  return data || []
}

export async function getCostPlanById(id) {
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) throw new Error('Not authenticated')

  const { data, error } = await supabase
    .from('cost_plans')
    .select('*')
    .eq('id', id)
    .eq('user_id', user.id)
    .single()

  if (error) throw error
  return data
}

export async function createCostPlan(costPlanData) {
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) throw new Error('Not authenticated')

  const { data, error } = await supabase
    .from('cost_plans')
    .insert({
      ...costPlanData,
      user_id: user.id
    })
    .select()
    .single()

  if (error) throw error
  return data
}

export async function updateCostPlan(id, costPlanData) {
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) throw new Error('Not authenticated')

  const { data, error } = await supabase
    .from('cost_plans')
    .update(costPlanData)
    .eq('id', id)
    .eq('user_id', user.id)
    .select()
    .single()

  if (error) throw error
  return data
}

export async function deleteCostPlan(id) {
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) throw new Error('Not authenticated')

  const { error } = await supabase
    .from('cost_plans')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id)

  if (error) throw error
  return { success: true }
}

// ============================================================
// CALCULATION HELPERS
// ============================================================

export function calculateTotal(costPlan) {
  if (!costPlan) return 0
  return (
    (costPlan.tuition || 0) +
    (costPlan.registration || 0) +
    (costPlan.accommodation || 0) +
    (costPlan.transport || 0) +
    (costPlan.food || 0) +
    (costPlan.books || 0) +
    (costPlan.internet || 0) +
    (costPlan.other || 0)
  )
}

export function calculateMonthlyTotal(costPlan) {
  return calculateTotal(costPlan) / 12
}

export function calculateFundingGap(costPlan, fundingAmount) {
  const total = calculateTotal(costPlan)
  const gap = total - (fundingAmount || 0)
  return {
    total,
    funding: fundingAmount || 0,
    gap: Math.max(0, gap)
  }
}

export function formatCurrency(amount) {
  if (!amount) return 'R0.00'
  return new Intl.NumberFormat('en-ZA', {
    style: 'currency',
    currency: 'ZAR',
    minimumFractionDigits: 2
  }).format(amount)
}

// ============================================================
// DATABASE TABLES REQUIRED
// ============================================================
// The following table must exist for this API to work:
//
// 1. cost_plans
//    - id (uuid)
//    - user_id (uuid)
//    - label (text)
//    - institution (text)
//    - tuition (numeric)
//    - registration (numeric)
//    - accommodation (numeric)
//    - transport (numeric)
//    - food (numeric)
//    - books (numeric)
//    - internet (numeric)
//    - other (numeric)
//    - total_annual (generated)
//    - total_monthly (generated)
//    - created_at (timestamptz)
//    - updated_at (timestamptz)
