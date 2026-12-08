// Shared building blocks for the public landing page and the discovery (/explore) experience.
import { Wordmark } from '../gallery'
import { useEffect, useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import {
  ArrowRight, Atom, Briefcase, Clock, Code2, Cog, Compass, FileText, GraduationCap, Hammer,
  HeartPulse, MapPin, Menu, Palette, PenLine, Sigma, Sparkles, Stethoscope, Target, Users,
  Wallet2, Wrench, X,
} from 'lucide-react'

// Explicit map keeps the bundle small (no wildcard lucide import)
const ICONS = {
  Atom, Briefcase, Code2, Cog, Compass, FileText, GraduationCap, Hammer, HeartPulse,
  Palette, PenLine, Sigma, Sparkles, Stethoscope, Target, Users, Wallet2, Wrench,
}

/* ─── Tones ─────────────────────────────────────────────
   Every card cover uses one of five brand tones. */
const TONES = {
  navy:  { bg: 'bg-brand-navy',  shape: 'bg-white/10',        text: 'text-white',      icon: 'text-white' },
  red:   { bg: 'bg-brand-red',   shape: 'bg-white/15',        text: 'text-white',      icon: 'text-white' },
  teal:  { bg: 'bg-brand-teal',  shape: 'bg-white/10',        text: 'text-white',      icon: 'text-brand-cream' },
  blue:  { bg: 'bg-brand-blue',  shape: 'bg-brand-navy/15',   text: 'text-white',      icon: 'text-white' },
  cream: { bg: 'bg-brand-cream', shape: 'bg-brand-red/15',    text: 'text-brand-navy', icon: 'text-brand-red' },
  sunset: { bg: 'bg-sunset-deep',     shape: 'bg-white/15',        text: 'text-white',      icon: 'text-white' },
}
export const tone = name => TONES[name] ?? TONES.navy

export function DynamicIcon({ name, ...props }) {
  const Icon = ICONS[name] ?? Sparkles
  return <Icon {...props} />
}

export const formatCount = n => (n >= 1000 ? `${(n / 1000).toFixed(1).replace(/\.0$/, '')}k` : String(n))

/* ─── Brand ─────────────────────────────────────────── */
export function Brand() {
  return <Wordmark />
}

/* ─── Buttons ───────────────────────────────────────── */
const BTN = {
  primary:   'bg-brand-navy text-white hover:bg-brand-red shadow-sm',
  accent:    'bg-brand-red text-white hover:bg-accent-hover shadow-sm',
  glow:      'bg-sunset-deep text-white shadow-glow hover:brightness-110',
  secondary: 'bg-white text-brand-navy border border-slate-200 hover:bg-slate-50 shadow-sm',
  ghost:     'text-brand-navy hover:bg-slate-100',
  inverted:  'bg-white text-brand-navy hover:bg-brand-cream',
  outlineInverted: 'text-white ring-1 ring-white/40 hover:bg-white/10',
}
export function Button({ to, href, variant = 'primary', size = 'md', className = '', children, ...props }) {
  const sizes = { sm: 'px-4 py-2 text-[13px]', md: 'px-5 py-2.5 text-sm', lg: 'px-6 py-3 text-sm' }
  const cls = `inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-red ${BTN[variant]} ${sizes[size]} ${className}`
  if (to) return <Link to={to} className={cls} {...props}>{children}</Link>
  if (href) return <a href={href} className={cls} {...props}>{children}</a>
  return <button type="button" className={cls} {...props}>{children}</button>
}

/* ─── Site navigation ───────────────────────────────── */
const NAV = [
  { label: 'Home', href: '/#home' },
  { label: 'About Us', href: '/#about' },
  { label: 'Featured Learners', href: '/#featured' },
  { label: 'Reviews', href: '/#reviews' },
  { label: 'Explore', to: '/explore' },
]

export function SiteNav() {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [open])

  const linkCls = 'rounded-full px-3 py-2 text-[13px] font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-brand-navy'

  return (
    <header className="relative z-30">
      <nav className="flex items-center justify-between gap-4 px-5 py-4 md:px-8" aria-label="Main">
        <Brand />
        <div className="hidden items-center gap-1 lg:flex">
          {NAV.map(item => item.to
            ? <NavLink key={item.label} to={item.to} className={({ isActive }) => `${linkCls} ${isActive ? 'text-brand-navy' : ''}`}>{item.label}</NavLink>
            : <a key={item.label} href={item.href} className={linkCls}>{item.label}</a>)}
        </div>
        <div className="flex items-center gap-1">
          <Link to="/login" className={`${linkCls} hidden sm:inline-flex`}>Login</Link>
          <Button to="/register" size="sm" className="hidden sm:inline-flex">Join for Free <ArrowRight size={14} /></Button>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="flex h-10 w-10 items-center justify-center rounded-full text-brand-navy hover:bg-slate-100 lg:hidden"
            aria-label="Open menu"
          >
            <Menu size={20} />
          </button>
        </div>
      </nav>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <button className="absolute inset-0 bg-brand-navy/40" aria-label="Close menu" onClick={() => setOpen(false)} />
          <div className="absolute inset-x-3 top-3 rounded-3xl bg-white p-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <Brand />
              <button onClick={() => setOpen(false)} className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-slate-100" aria-label="Close menu">
                <X size={20} />
              </button>
            </div>
            <div className="mt-4 flex flex-col">
              {NAV.map(item => item.to
                ? <Link key={item.label} to={item.to} onClick={() => setOpen(false)} className="rounded-2xl px-3 py-3 text-base font-semibold text-brand-navy hover:bg-slate-50">{item.label}</Link>
                : <a key={item.label} href={item.href} onClick={() => setOpen(false)} className="rounded-2xl px-3 py-3 text-base font-semibold text-brand-navy hover:bg-slate-50">{item.label}</a>)}
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <Button to="/login" variant="secondary">Login</Button>
              <Button to="/register">Join for Free</Button>
            </div>
          </div>
        </div>
      )}
    </header>
  )
}

/* ─── Section heading ───────────────────────────────── */
export function SectionHeader({ eyebrow, title, description, action, align = 'left', inverted = false }) {
  const center = align === 'center'
  return (
    <div className={`flex flex-col gap-4 ${center ? 'items-center text-center' : 'sm:flex-row sm:items-end sm:justify-between'}`}>
      <div className={center ? 'max-w-2xl' : 'max-w-xl'}>
        {eyebrow && (
          <p className={`inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest ${inverted ? 'text-brand-cream/70' : 'text-brand-red'}`}>
            <span className="h-1.5 w-1.5 rounded-full bg-current" />{eyebrow}
          </p>
        )}
        <h2 className={`mt-3 text-3xl font-extrabold tracking-tighter sm:text-4xl ${inverted ? 'text-white' : 'text-brand-navy'}`}>{title}</h2>
        {description && <p className={`mt-3 text-base leading-7 ${inverted ? 'text-white/70' : 'text-slate-600'}`}>{description}</p>}
      </div>
      {action}
    </div>
  )
}

/* ─── Cover: diamond-cropped colour composition ─────── */
export function Cover({ toneName = 'navy', icon, className = '', children, iconSize = 44 }) {
  const t = tone(toneName)
  return (
    <div className={`relative overflow-hidden ${t.bg} ${className}`}>
      <div className={`absolute -right-10 -top-10 h-44 w-44 rotate-45 rounded-[2.5rem] ${t.shape}`} />
      <div className={`absolute -bottom-16 left-1/3 h-40 w-40 rotate-45 rounded-[2.5rem] ${t.shape}`} />
      {icon && <DynamicIcon name={icon} size={iconSize} strokeWidth={1.6} className={`absolute right-5 top-5 ${t.icon}`} />}
      {children}
    </div>
  )
}

/* ─── Tag / meta ────────────────────────────────────── */
export function Tag({ children, inverted = false }) {
  return (
    <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide ${inverted ? 'bg-white text-brand-navy' : 'bg-slate-100 text-slate-700'}`}>
      {children}
    </span>
  )
}

/* ─── Course card ───────────────────────────────────── */
export function CourseCard({ course, className = '' }) {
  const t = tone(course.tone)
  return (
    <Link
      to="/register"
      className={`group block overflow-hidden rounded-3xl transition-transform duration-200 hover:-translate-y-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-red ${className}`}
    >
      <Cover toneName={course.tone} icon={course.icon} className="flex h-48 flex-col justify-end rounded-3xl p-4">
        <p className={`relative text-[15px] font-extrabold uppercase leading-tight tracking-tight ${t.text}`}>{course.title}</p>
        <div className="relative mt-2 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Tag inverted>{course.tag}</Tag>
            <span className={`inline-flex items-center gap-1 text-[11px] font-semibold ${t.text} opacity-80`}>
              <Clock size={12} /> {course.minutes} min
            </span>
          </div>
          <span className={`text-sm font-extrabold ${t.text}`}>Free</span>
        </div>
      </Cover>
    </Link>
  )
}

/* ─── Community card ────────────────────────────────── */
export function CommunityCard({ community, compact = false }) {
  return (
    <article className="group flex h-full flex-col rounded-3xl border border-slate-200 bg-white p-3 transition-shadow hover:shadow-lg">
      <Cover toneName={community.tone} icon={community.icon} iconSize={compact ? 32 : 40} className={`${compact ? 'h-24' : 'h-32'} rounded-2xl`}>
        {community.active && (
          <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-bold text-brand-navy">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Active now
          </span>
        )}
      </Cover>
      <div className="flex flex-1 flex-col px-2 pb-2 pt-4">
        <h3 className="text-base font-extrabold tracking-tight text-brand-navy">{community.name}</h3>
        {!compact && <p className="mt-1.5 text-sm leading-6 text-slate-600">{community.blurb}</p>}
        <div className="mt-auto flex items-center justify-between pt-4">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500">
            <Users size={14} /> {formatCount(community.members)} members
          </span>
          <Link to="/community" className="rounded-full bg-brand-navy px-3.5 py-1.5 text-xs font-bold text-white transition-colors hover:bg-brand-red">
            Join
          </Link>
        </div>
      </div>
    </article>
  )
}

/* ─── Event row ─────────────────────────────────────── */
export function EventCard({ event }) {
  return (
    <article className="group flex items-center gap-4 rounded-3xl border border-slate-200 bg-white p-3 pr-5 transition-shadow hover:shadow-lg">
      <div className="flex h-16 w-16 flex-shrink-0 flex-col items-center justify-center rounded-2xl bg-brand-cream text-brand-navy">
        <span className="text-xl font-extrabold leading-none">{event.day}</span>
        <span className="mt-0.5 text-[11px] font-bold uppercase tracking-wide text-brand-red">{event.month}</span>
      </div>
      <div className="min-w-0 flex-1">
        <h3 className="truncate text-[15px] font-bold text-brand-navy">{event.title}</h3>
        <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs font-medium text-slate-500">
          <span className="inline-flex items-center gap-1"><Clock size={12} /> {event.time}</span>
          <span className="inline-flex items-center gap-1"><MapPin size={12} /> {event.mode}</span>
          <span>{event.spots} spots</span>
        </p>
      </div>
      <Link
        to="/events"
        aria-label={`RSVP to ${event.title}`}
        className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full border border-slate-200 text-brand-navy transition-colors group-hover:border-brand-navy group-hover:bg-brand-navy group-hover:text-white"
      >
        <ArrowRight size={16} />
      </Link>
    </article>
  )
}

/* ─── Horizontal scroller ───────────────────────────── */
export function Scroller({ children, className = '' }) {
  return (
    <div className={`no-scrollbar -mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-5 px-5 pb-2 ${className}`}>
      {children}
    </div>
  )
}

/* ─── Category chips ────────────────────────────────── */
export function CategoryChips({ categories, value, onChange }) {
  return (
    <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5" role="tablist" aria-label="Categories">
      {categories.map(cat => {
        const active = cat.id === value
        return (
          <button
            key={cat.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(cat.id)}
            className={`flex-shrink-0 rounded-full px-4 py-2 text-[13px] font-bold transition-colors ${active ? 'bg-brand-navy text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:text-brand-navy'}`}
          >
            {cat.label}
          </button>
        )
      })}
    </div>
  )
}

/* ─── Footer ────────────────────────────────────────── */
export function SiteFooter() {
  const cols = [
    ['Product', [['Explore', '/explore'], ['Pathway advisor', '/register'], ['Funding directory', '/register'], ['Cost planner', '/register']]],
    ['Community', [['About us', '/#about'], ['Featured learners', '/#featured'], ['Reviews', '/#reviews']]],
    ['Account', [['Login', '/login'], ['Join for free', '/register']]],
  ]
  return (
    <footer className="mx-auto max-w-7xl scroll-mt-6 px-2 pb-10 pt-14">
      <div className="grid gap-10 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div className="max-w-sm">
          <Brand />
          <p className="mt-4 text-sm leading-6 text-slate-600">
            EduPath SA helps South African learners find a study path, fund it and meet the people walking it with them — from matric to graduation.
          </p>
        </div>
        {cols.map(([heading, links]) => (
          <div key={heading}>
            <p className="text-xs font-bold uppercase tracking-widest text-slate-400">{heading}</p>
            <ul className="mt-4 space-y-2.5">
              {links.map(([label, href]) => (
                <li key={label}>
                  {href.startsWith('/#')
                    ? <a href={href} className="text-sm font-medium text-slate-600 hover:text-brand-navy">{label}</a>
                    : <Link to={href} className="text-sm font-medium text-slate-600 hover:text-brand-navy">{label}</Link>}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="mt-12 flex flex-col gap-3 border-t border-slate-200 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
        <p className="max-w-2xl leading-5">
          Recommendations are for guidance only. Confirm admission requirements and funding details with the relevant institution or funder.
        </p>
        <p>© {new Date().getFullYear()} DataFyre</p>
      </div>
    </footer>
  )
}
