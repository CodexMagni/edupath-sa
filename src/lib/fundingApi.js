// src/lib/fundingApi.js
// Funding opportunities API
import { supabase } from './supabase'

// ============================================================
// FUNDING OPPORTUNITIES API
// ============================================================

export async function getFundingOpportunities(params = {}) {
  const userId = await getUserId()
  
  // Check if user is admin
  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', userId)
    .maybeSingle()

  if (profileError) throw profileError
  const isAdmin = profile?.role === 'admin' || profile?.role === 'system_admin'

  let query = supabase
    .from('funding_opportunities')
    // application_status: computed in SQL from the opening and closing dates.
    .select('*, application_status', { count: 'exact' })

  // Only show verified to non-admins
  if (!isAdmin) {
    query = query.eq('verification_status', 'verified')
  }

  // Search
  if (params.search) {
    query = query.or(`
      provider.ilike.%${params.search}%, 
      opportunity_name.ilike.%${params.search}%,
      description.ilike.%${params.search}%,
      eligibility.ilike.%${params.search}%
    `)
  }

  // Filter by provider
  if (params.provider) {
    query = query.eq('provider', params.provider)
  }

  // Filter by category
  if (params.category) {
    query = query.ilike('study_fields', `%${params.category}%`)
  }

  // Filter by province
  if (params.province) {
    query = query.eq('province', params.province)
  }

  // Filter by qualification
  if (params.qualification) {
    query = query.ilike('qualification_req', `%${params.qualification}%`)
  }

  // Filter by closing date (opening)
  if (params.openingFrom) {
    query = query.gte('opening_date', params.openingFrom)
  }

  if (params.openingTo) {
    query = query.lte('opening_date', params.openingTo)
  }

  // Filter by closing date (deadline)
  if (params.closingFrom) {
    query = query.gte('closing_date', params.closingFrom)
  }

  if (params.closingTo) {
    query = query.lte('closing_date', params.closingTo)
  }

  // Only show upcoming deadlines
  if (params.upcomingOnly) {
    const today = new Date().toISOString().split('T')[0]
    query = query.gte('closing_date', today).eq('verification_status', 'verified')
  }

  if (params.page && params.limit) {
    const start = (params.page - 1) * params.limit
    const end = start + params.limit - 1
    query = query.range(start, end)
  }

  const { data, error, count } = await query.order('created_at', { ascending: false })

  if (error) throw error
  return {
    data: data || [],
    count: count || 0,
    page: params.page || 1,
    limit: params.limit || (data?.length || 0)
  }
}

export async function getFundingOpportunityById(id) {
  const { data, error } = await supabase
    .from('funding_opportunities')
    .select('*')
    .eq('id', id)
    .single()

  if (error) throw error
  return data
}

export async function verifyFundingOpportunity(id, verified = true, notes = null) {
  await requireFundingAdmin()

  const { data, error } = await supabase
    .from('funding_opportunities')
    .update({
      verification_status: verified ? 'verified' : 'unverified',
      last_verified: new Date().toISOString().split('T')[0],
      last_checked_at: new Date().toISOString(),
    })
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return data
}

async function requireFundingAdmin() {
  const userId = await getUserId()
  const { data: profile, error } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', userId)
    .maybeSingle()

  if (error) throw error
  if (!['admin', 'system_admin'].includes(profile?.role)) {
    throw new Error('Unauthorized: Admin access required')
  }
  return userId
}

export async function createFundingOpportunity(opportunity) {
  const userId = await requireFundingAdmin()
  const { data, error } = await supabase
    .from('funding_opportunities')
    .insert({ ...opportunity, created_by: userId, verification_status: 'pending' })
    .select()
    .single()

  if (error) throw error
  return data
}

export async function updateFundingOpportunity(id, opportunity) {
  await requireFundingAdmin()
  const { data, error } = await supabase
    .from('funding_opportunities')
    .update(opportunity)
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return data
}

export async function deleteFundingOpportunity(id) {
  await requireFundingAdmin()
  const { error } = await supabase
    .from('funding_opportunities')
    .delete()
    .eq('id', id)

  if (error) throw error
  return { success: true }
}

export async function getFundingByProvider(provider) {
  const userId = await getUserId()
  
  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', userId)
    .maybeSingle()

  if (profileError) throw profileError
  const isAdmin = profile?.role === 'admin' || profile?.role === 'system_admin'

  let query = supabase
    .from('funding_opportunities')
    .select('*')

  if (!isAdmin) {
    query = query.eq('verification_status', 'verified')
  }

  query = query.eq('provider', provider).order('opportunity_name')

  const { data, error } = await query

  if (error) throw error
  return data || []
}

export async function getFundingByField(field) {
  const userId = await getUserId()
  
  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', userId)
    .maybeSingle()

  if (profileError) throw profileError
  const isAdmin = profile?.role === 'admin' || profile?.role === 'system_admin'

  let query = supabase
    .from('funding_opportunities')
    .select('*')

  if (!isAdmin) {
    query = query.eq('verification_status', 'verified')
  }

  query = query.ilike('study_fields', `%${field}%`).order('opportunity_name')

  const { data, error } = await query

  if (error) throw error
  return data || []
}

// ============================================================
// SAVED FUNDING API
// ============================================================

export async function getSavedFunding(params = {}) {
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) throw new Error('Not authenticated')

  let query = supabase
    .from('saved_funding')
    .select(`
      id,
      funding_id,
      notes,
      created_at,
      funding:funding_id (
        id,
        provider,
        opportunity_name,
        description,
        eligibility,
        study_fields,
        qualification_req,
        min_funding_amount,
        max_funding_amount,
        opening_date,
        closing_date,
        official_url,
        verification_status
      )
    `)
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })

  if (params.search) {
    query = query.ilike('funding.opportunity_name', `%${params.search}%`)
  }

  if (params.page && params.limit) {
    const start = (params.page - 1) * params.limit
    const end = start + params.limit - 1
    query = query.range(start, end)
  }

  const { data, error, count } = await query

  if (error) throw error
  return {
    data: data || [],
    count: count || 0,
    page: params.page || 1,
    limit: params.limit || (data?.length || 0)
  }
}

export async function isFundingSaved(fundingId) {
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) return false

  const { data, error } = await supabase
    .from('saved_funding')
    .select('id')
    .eq('user_id', user.id)
    .eq('funding_id', fundingId)
    .maybeSingle()

  if (error) return false
  return !!data
}

export async function saveFunding(fundingId) {
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) throw new Error('Not authenticated')

  // Check if already saved
  const isAlreadySaved = await isFundingSaved(fundingId)
  if (isAlreadySaved) {
    throw new Error('This funding opportunity is already saved')
  }

  const { data, error } = await supabase
    .from('saved_funding')
    .insert({
      user_id: user.id,
      funding_id: fundingId
    })
    .select()
    .single()

  if (error) throw error
  return data
}

export async function unsaveFunding(fundingId) {
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) throw new Error('Not authenticated')

  const { error } = await supabase
    .from('saved_funding')
    .delete()
    .eq('user_id', user.id)
    .eq('funding_id', fundingId)

  if (error) throw error
  return { success: true }
}

// ============================================================
// HELPERS
// ============================================================

export async function getUserId() {
  const { data: { user }, error } = await supabase.auth.getUser()
  if (error) throw error
  if (!user) throw new Error('Not authenticated')
  return user.id
}

// ============================================================
// DATABASE TABLES REQUIRED
// ============================================================
// The following tables must exist for this API to work:
//
// 1. funding_opportunities
//    - id (uuid)
//    - provider (text)
//    - opportunity_name (text)
//    - description (text)
//    - eligibility (text)
//    - study_fields (text[])
//    - qualification_req (text)
//    - min_funding_amount (numeric)
//    - max_funding_amount (numeric)
//    - opening_date (date)
//    - closing_date (date)
//    - official_url (text)
//    - last_verified (date)
//    - last_checked_at (timestamptz), last_check_result (jsonb)
//    - application_status(funding_opportunities) computed field (SQL)
//    - verification_status (text)
//    - created_at (timestamptz)
//    - updated_at (timestamptz)
//
// 2. saved_funding
//    - id (uuid)
//    - user_id (uuid)
//    - funding_id (uuid)
//    - notes (text)
//    - created_at (timestamptz)
//    - unique(user_id, funding_id)
