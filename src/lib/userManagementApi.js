import { supabase } from './supabase'

async function invokeManagement(action, details = {}) {
  const { data, error } = await supabase.functions.invoke('manage-users', {
    body: { action, ...details },
  })
  if (error) throw new Error(data?.error || error.message)
  if (data?.error) throw new Error(data.error)
  return data
}

export async function listManagedUsers(page = 1, perPage = 50) {
  return invokeManagement('list', { page, perPage })
}

export async function inviteManagedUser({ email, fullName, role }) {
  return invokeManagement('invite', { email, fullName, role })
}

export async function changeManagedUserRole(userId, role) {
  return invokeManagement('change-role', { userId, role })
}

export async function setManagedUserActive(userId, active) {
  return invokeManagement('set-active', { userId, active })
}
