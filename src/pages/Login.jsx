
import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabase'
import toast from 'react-hot-toast'
import Spinner from '../components/Spinner'
import BackButton from '../components/BackButton'
import { useI18n } from '../context/I18nContext'
import { getDashboardPathForRole } from '../lib/rbac'
import { Wordmark } from '../components/gallery'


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
