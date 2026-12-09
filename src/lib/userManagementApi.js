import { FunctionCallError, invokeFunction } from './edgeFunctions'

// Same list the manage-users Edge Function accepts.
export const MANAGED_ROLES = ['learner', 'staff', 'content_admin', 'admin', 'system_admin']

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// Checked here first so a typo gets a clear message without a server round trip.
// The Edge Function checks everything again.
function invalid(message) {
  throw new FunctionCallError(message, 400, 'validation')
}

function checkRole(role) {
  if (!MANAGED_ROLES.includes(role)) invalid('Select a valid account role.')
}

function checkUserId(userId) {
  if (typeof userId !== 'string' || !UUID_PATTERN.test(userId)) invalid('That account could not be identified. Refresh the page and try again.')
}

async function invokeManagement(action, details = {}) {
  return invokeFunction('manage-users', { action, ...details })
}

export async function listManagedUsers(page = 1, perPage = 50) {
  const safePage = Number.isInteger(page) && page > 0 ? page : 1
  const safePerPage = Number.isInteger(perPage) ? Math.min(Math.max(perPage, 1), 100) : 50
  return invokeManagement('list', { page: safePage, perPage: safePerPage })
}

export async function inviteManagedUser({ email, fullName, role }) {
  const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : ''
  const cleanName = typeof fullName === 'string' ? fullName.trim().replace(/\s+/g, ' ') : ''
  if (!EMAIL_PATTERN.test(cleanEmail)) invalid('Enter a valid email address, for example name@example.com.')
  if (cleanName.length < 2) invalid('Enter the person’s full name.')
  if (cleanName.length > 200) invalid('The name is too long (200 characters at most).')
  checkRole(role)
  return invokeManagement('invite', { email: cleanEmail, fullName: cleanName, role })
}

export async function changeManagedUserRole(userId, role) {
  checkUserId(userId)
  checkRole(role)
  return invokeManagement('change-role', { userId, role })
}

export async function setManagedUserActive(userId, active) {
  checkUserId(userId)
  if (typeof active !== 'boolean') invalid('Choose whether the account should be active.')
  return invokeManagement('set-active', { userId, active })
}
