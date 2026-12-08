
import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabase'
import toast from 'react-hot-toast'
import Spinner from '../components/Spinner'
import BackButton from '../components/BackButton'
import { useI18n } from '../context/I18nContext'
import { getDashboardPathForRole } from '../lib/rbac'
import { ShieldCheck, Zap, Users, Sparkles, GraduationCap } from 'lucide-react'
import { Wordmark } from '../components/gallery'

const QUICK_ACCOUNTS = [
  {
    role: 'System Administrator',
    badge: 'sysadmin',
    badgeClass: 'bg-red-900/10 text-red-700 border-red-300',
    email: 'sysadmin@edupathsa.co.za',
    password: 'edupathsa@123',
    icon: ShieldCheck,
    desc: 'Full platform & infrastructure control',
  },
  {
    role: 'Administrator',
    badge: 'admin',
    badgeClass: 'bg-amber-900/10 text-amber-800 border-amber-300',
    email: 'admin@edupathsa.co.za',
    password: 'edupathsa@123',
    icon: ShieldCheck,
    desc: 'Institutions, courses, admissions & data',
  },
  {
    role: 'Content Administrator',
    badge: 'content',
    badgeClass: 'bg-purple-900/10 text-purple-700 border-purple-300',
    email: 'content@edupathsa.co.za',
    password: 'edupathsa@123',
    icon: Zap,
    desc: 'Course catalogue & funding opportunities',
  },
  {
    role: 'Staff Member',
    badge: 'staff',
    badgeClass: 'bg-blue-900/10 text-blue-700 border-blue-300',
    email: 'staff@edupathsa.co.za',
    password: 'edupathsa@123',
    icon: Users,
    desc: 'Verification queues & institutional records',
  },
  {
    role: 'Learner / Student',
    badge: 'learner',
    badgeClass: 'bg-emerald-900/10 text-emerald-800 border-emerald-300',
    email: 'learner@edupathsa.co.za',
    password: 'edupathsa@123',
    icon: GraduationCap,
    desc: 'APS, AI pathway matching & tracking',
  },
]

export default function Login() {
  const { signIn } = useAuth()
  const { tr } = useI18n()
  const location = useLocation()
  const navigate = useNavigate()

  const [form, setForm] = useState({
    email: location.state?.email ?? '',
    password: '',
  })

  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setLoading(true)

    try {
      const { data, error } = await signIn(form)

      if (error) {
        toast.error(error.message)
        return
      }

      toast.success('Welcome back!')
      const userId = data?.user?.id
      if (!userId) throw new Error('Signed in, but the account profile could not be identified.')
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', userId)
        .maybeSingle()
      if (profileError) throw new Error(`Signed in, but the account role could not be loaded: ${profileError.message}`)
      navigate(getDashboardPathForRole(profile?.role))
    } catch (error) {
      toast.error(error.message || 'Unable to sign in.')
    } finally {
      setLoading(false)
    }
  }

  async function handleQuickLogin(account) {
    setLoading(true)
    setForm({ email: account.email, password: account.password })

    try {
      const { data, error } = await signIn({
        email: account.email,
        password: account.password,
      })

      if (error) {
        toast.error(error.message)
        return
      }

      toast.success(`Signed in as ${account.role}!`)
      const userId = data?.user?.id
      if (!userId) throw new Error('Signed in, but the account profile could not be identified.')
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', userId)
        .maybeSingle()
      if (profileError) throw new Error(`Signed in, but the account role could not be loaded: ${profileError.message}`)
      navigate(getDashboardPathForRole(profile?.role))
    } catch (error) {
      toast.error(error.message || 'Unable to quick login.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      className="min-h-screen flex"
      style={{ background: 'var(--pageBG)' }}
    >
      {/* Left panel — branding */}
      <div className="hidden lg:flex flex-col justify-between w-1/2 bg-[#0b0b0c] bg-spotlight text-ink p-12 border-r border-stone-200">
        <div className="flex items-center">
            <Wordmark />
          </div>

        <div>
          <h2 className="whitespace-pre-line font-serif text-4xl tracking-tighter leading-tight mb-6 text-ink">
            {tr('hero_title')}
          </h2>

          <p className="text-sm text-stone-400 leading-relaxed max-w-xs">
            {tr('hero_sub')}
          </p>
        </div>

        <p className="text-2xs text-stone-600 uppercase tracking-widest">
          Powered by Google Gemini
        </p>
      </div>

      {/* Right panel — access options */}
      <div className="flex-1 min-w-0 flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm">
          <div className="mb-6">
            <BackButton fallbackTo="/" label="Back" />
          </div>
          {/* Mobile logo */}
          <div className="flex items-center mb-10 lg:hidden">
            <Wordmark />
          </div>

          <h1 className="font-serif text-2xl tracking-tight mb-1">{tr('welcome_to')}</h1>

          <p className="text-xs text-stone-500 mb-8">{tr('login_subtitle')}</p>

          {location.state?.confirmationRequired && (
            <p role="status" className="text-xs text-stone-600 bg-stone-100 p-3 mb-5">
              {tr('confirmation_notice')}
            </p>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="email" className="label">
                {tr('email')}
              </label>
              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                className="input"
                placeholder="you@example.com"
                value={form.email}
                onChange={(e) =>
                  setForm((v) => ({
                    ...v,
                    email: e.target.value,
                  }))
                }
              />
            </div>

            <div>
              <label htmlFor="password" className="label">
                {tr('password')}
              </label>
              <input
                id="password"
                type="password"
                required
                autoComplete="current-password"
                className="input"
                placeholder="Your password"
                value={form.password}
                onChange={(e) =>
                  setForm((v) => ({
                    ...v,
                    password: e.target.value,
                  }))
                }
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full flex items-center justify-center gap-2 py-3"
            >
              {loading ? (
                <>
                  <Spinner size="sm" />
                  {tr('signing_in')}
                </>
              ) : (
                tr('sign_in')
              )}
            </button>
          </form>

          <p className="text-xs text-stone-500 mt-6 text-center">
            {tr('no_account')}{' '}
            <Link
              to="/register"
              className="text-ink font-medium underline underline-offset-2 hover:no-underline"
            >
              {tr('create_account')}
            </Link>
          </p>

          {/* Quick Login Section */}
          <div className="mt-8 pt-6 border-t border-stone-200">
            <div className="flex items-center justify-between mb-3">
              <span className="text-2xs font-mono uppercase tracking-widest text-stone-500 font-semibold">
                Quick Demo Logins
              </span>
              <span className="text-2xs text-stone-400">Click to sign in</span>
            </div>

            <div className="space-y-2">
              {QUICK_ACCOUNTS.map((acc) => {
                const IconComponent = acc.icon
                return (
                  <button
                    key={acc.email}
                    type="button"
                    disabled={loading}
                    onClick={() => handleQuickLogin(acc)}
                    className="w-full text-left p-2.5 bg-white hover:bg-stone-50 border border-stone-200 hover:border-stone-400 transition-all rounded flex items-center justify-between group shadow-sm disabled:opacity-50"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-7 h-7 rounded bg-stone-100 flex items-center justify-center shrink-0 text-stone-600 group-hover:text-ink">
                        <IconComponent size={14} />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-medium text-stone-900 truncate">
                            {acc.role}
                          </span>
                          <span
                            className={`text-[10px] px-1.5 py-0.5 rounded border uppercase tracking-wider font-mono font-medium ${acc.badgeClass}`}
                          >
                            {acc.badge}
                          </span>
                        </div>
                        <p className="text-[11px] text-stone-500 font-mono truncate">
                          {acc.email}
                        </p>
                      </div>
                    </div>
                    <div className="text-[11px] text-stone-400 group-hover:text-ink shrink-0 font-mono ml-2">
                      edupathsa@123 →
                    </div>
                  </button>
                )
              })}
            </div>
          </div>

          <p className="mt-6 text-center">
            <Link
              to="/"
              className="text-2xs text-stone-400 uppercase tracking-widest hover:text-ink transition-colors"
            >
              ← Back to home
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
