import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import {
  ArrowRight, Bell, Bookmark, BookmarkCheck, CalendarDays, Clock, Compass, Heart, Home,
  Search, SearchX, User, Users, X,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import {
  Brand, Button, CategoryChips, CommunityCard, Cover, CourseCard, DynamicIcon, EventCard,
  Scroller, SiteNav, Tag, tone,
} from '../components/marketing'
import { CATEGORIES, COMMUNITIES, COURSES, EVENTS, OPPORTUNITIES } from '../data/discover'

const SPOTLIGHTS = [
  {
    id: 'sp1', tag: 'NSFAS 2027', tone: 'red', icon: 'Wallet2',
    title: 'Funding Friday: bursary clinic',
    kicker: 'Get your documents right first time',
    body: 'A live walk-through of NSFAS and bursary applications — what to upload, common mistakes and deadlines.',
  },
  {
    id: 'sp2', tag: 'Pathways', tone: 'navy', icon: 'Compass',
    title: 'Not sure what to study?',
    kicker: 'Match your subjects to real options',
    body: 'Tell us your subjects and marks — we’ll show degrees, diplomas and TVET routes that could fit.',
  },
  {
    id: 'sp3', tag: 'Wellbeing', tone: 'teal', icon: 'HeartPulse',
    title: 'Exam season, sorted',
    kicker: 'Study plans that leave room to breathe',
    body: 'Practical routines, stress tips and people to talk to when it all feels like a lot.',
  },
]

const NOTIFICATIONS = [
  { id: 'n1', text: 'NSFAS walk-through starts 14 Jan at 18:00', time: '2h' },
  { id: 'n2', text: '3 new bursaries match the STEM category', time: '1d' },
  { id: 'n3', text: 'Matric Class of 2027 has 120 new posts', time: '2d' },
]

const matches = (q, ...fields) => fields.some(f => f?.toLowerCase().includes(q))

/* ─── Mobile app header ─────────────────────────────── */
function AppHeader({ user }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  useEffect(() => {
    if (!open) return
    const close = e => { if (!ref.current?.contains(e.target)) setOpen(false) }
    const esc = e => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', esc) }
  }, [open])

  return (
    <div className="flex items-center justify-between">
      <Brand />
      <div className="flex items-center gap-2">
        <div className="relative" ref={ref}>
          <button
            type="button"
            onClick={() => setOpen(o => !o)}
            className="relative flex h-10 w-10 items-center justify-center rounded-full bg-white text-brand-navy ring-1 ring-slate-200"
            aria-label="Notifications"
            aria-expanded={open}
          >
            <Bell size={18} />
            <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-brand-red ring-2 ring-white" />
          </button>
          {open && (
            <div className="absolute right-0 top-12 z-40 w-72 rounded-3xl bg-white p-2 shadow-2xl ring-1 ring-slate-200">
              <p className="px-3 pb-1 pt-2 text-xs font-bold uppercase tracking-widest text-slate-400">Notifications</p>
              {NOTIFICATIONS.map(n => (
                <div key={n.id} className="flex gap-3 rounded-2xl px-3 py-2.5 hover:bg-slate-50">
                  <span className="mt-1.5 h-2 w-2 flex-shrink-0 rounded-full bg-brand-red" />
                  <p className="flex-1 text-sm font-medium text-brand-navy">{n.text}</p>
                  <span className="text-xs text-slate-400">{n.time}</span>
                </div>
              ))}
            </div>
          )}
        </div>
        <Link
          to={user ? '/profile' : '/login'}
          aria-label={user ? 'Your profile' : 'Log in'}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-navy text-white"
        >
          <User size={18} />
        </Link>
      </div>
    </div>
  )
}

/* ─── Spotlight (hero card with More / Skip) ────────── */
function Spotlight() {
  const [index, setIndex] = useState(0)
  const [saved, setSaved] = useState({})
  const item = SPOTLIGHTS[index]
  const isSaved = saved[item.id]

  const toggleSave = () => {
    setSaved(s => ({ ...s, [item.id]: !s[item.id] }))
    toast.success(isSaved ? 'Removed from saved' : 'Saved for later')
  }

  return (
    <article className="overflow-hidden rounded-[2rem] bg-white shadow-[0_20px_50px_-24px_rgba(12,50,74,0.35)] md:grid md:grid-cols-2">
      <Cover toneName={item.tone} icon={item.icon} iconSize={64} className="h-56 md:h-full md:min-h-[22rem]">
        {/* diagonal cut into the white content area, echoing the reference */}
        <div className="absolute -bottom-24 -left-10 h-48 w-[140%] -rotate-[14deg] bg-white md:hidden" />
        <button
          type="button"
          onClick={toggleSave}
          aria-label={isSaved ? 'Remove from saved' : 'Save'}
          className="absolute left-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-brand-navy"
        >
          {isSaved ? <BookmarkCheck size={18} className="text-brand-red" /> : <Bookmark size={18} />}
        </button>
      </Cover>
      <div className="relative p-6 pt-2 md:p-10">
        <Tag>{item.tag}</Tag>
        <h2 className="mt-3 text-3xl font-extrabold uppercase leading-[0.95] tracking-tighter text-brand-navy sm:text-4xl">{item.title}</h2>
        <p className="mt-4 flex items-center gap-2 text-sm font-bold text-brand-navy">
          <span className="h-0 w-0 border-y-[5px] border-l-[7px] border-y-transparent border-l-brand-red" />
          {item.kicker}
        </p>
        <p className="mt-1.5 text-sm leading-6 text-slate-600">{item.body}</p>
        <div className="mt-6 flex items-center gap-2">
          <Link to="/register" className="inline-flex items-center gap-2 rounded-xl bg-brand-navy px-5 py-3 text-sm font-extrabold uppercase tracking-wide text-white transition-colors hover:bg-brand-red">
            More <ArrowRight size={15} />
          </Link>
          <button
            type="button"
            onClick={() => setIndex(i => (i + 1) % SPOTLIGHTS.length)}
            className="rounded-xl bg-slate-100 px-5 py-3 text-sm font-extrabold uppercase tracking-wide text-slate-700 transition-colors hover:bg-slate-200"
          >
            Skip
          </button>
          <div className="ml-auto flex items-center gap-1.5" aria-label={`Spotlight ${index + 1} of ${SPOTLIGHTS.length}`}>
            {SPOTLIGHTS.map((s, i) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`Show spotlight ${i + 1}`}
                className={`h-1.5 rounded-full transition-all ${i === index ? 'w-6 bg-brand-navy' : 'w-1.5 bg-slate-300'}`}
              />
            ))}
          </div>
        </div>
      </div>
    </article>
  )
}

/* ─── Opportunity card (diamond corner + big figure) ── */
function OpportunityCard({ item }) {
  const t = tone(item.tone)
  return (
    <article className="relative flex h-64 w-72 flex-shrink-0 snap-start flex-col overflow-hidden rounded-[2rem] bg-white p-6 ring-1 ring-slate-200">
      <Tag>{item.category}</Tag>
      <h3 className="mt-3 max-w-[11rem] text-xl font-extrabold uppercase leading-[1.02] tracking-tighter text-brand-navy">{item.title}</h3>
      <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500">
        <Clock size={12} /> {item.meta}
      </p>
      <Link to="/register" className="mt-auto inline-flex w-fit items-center gap-2 rounded-xl bg-brand-navy px-4 py-2.5 text-xs font-extrabold uppercase tracking-wide text-white transition-colors hover:bg-brand-red">
        More <ArrowRight size={13} />
      </Link>
      <div className={`absolute -bottom-12 -right-12 h-40 w-40 rotate-45 rounded-[2.25rem] ${t.bg}`} />
      <DynamicIcon name={item.icon} size={28} className={`absolute bottom-6 right-6 ${t.icon}`} />
    </article>
  )
}

function Row({ title, count, children, id }) {
  return (
    <section id={id} className="mt-10 scroll-mt-24">
      <div className="mb-4 flex items-end justify-between">
        <h2 className="text-xl font-extrabold tracking-tight text-brand-navy sm:text-2xl">{title}</h2>
        {count != null && <span className="text-xs font-bold text-slate-400">{count} results</span>}
      </div>
      {children}
    </section>
  )
}

/* ─── Bottom tab bar (mobile only) ──────────────────── */
function TabBar() {
  const tabs = [
    { label: 'Discover', icon: Home, href: '#top', active: true },
    { label: 'Courses', icon: Compass, href: '#courses' },
    { label: 'People', icon: Users, href: '#communities' },
    { label: 'Events', icon: CalendarDays, href: '#events' },
    { label: 'Saved', icon: Heart, to: '/register' },
  ]
  return (
    <nav className="fixed inset-x-3 bottom-3 z-30 rounded-full bg-brand-navy p-1.5 shadow-2xl lg:hidden" aria-label="App">
      <ul className="flex items-center justify-between">
        {tabs.map(({ label, icon: Icon, href, to, active }) => {
          const cls = `flex flex-col items-center gap-0.5 rounded-full px-3 py-2 text-[10px] font-bold ${active ? 'bg-white text-brand-navy' : 'text-white/70 hover:text-white'}`
          const inner = <><Icon size={18} /><span>{label}</span></>
          return <li key={label}>{to ? <Link to={to} className={cls}>{inner}</Link> : <a href={href} className={cls} aria-current={active ? 'page' : undefined}>{inner}</a>}</li>
        })}
      </ul>
    </nav>
  )
}

export default function Explore() {
  const { user } = useAuth()
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('all')

  const q = query.trim().toLowerCase()
  const inCat = item => category === 'all' || item.category === category

  const results = useMemo(() => ({
    courses: COURSES.filter(c => inCat(c) && (!q || matches(q, c.title, c.tag))),
    communities: COMMUNITIES.filter(c => inCat(c) && (!q || matches(q, c.name, c.blurb))),
    events: EVENTS.filter(e => inCat(e) && (!q || matches(q, e.title, e.mode))),
    opportunities: OPPORTUNITIES.filter(o => inCat(o) && (!q || matches(q, o.title))),
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [q, category])

  const filtering = q || category !== 'all'
  const total = Object.values(results).reduce((n, list) => n + list.length, 0)

  return (
    <div id="top" className="min-h-screen bg-mist pb-28 text-brand-navy lg:pb-10">
      {/* Desktop: full site nav. Mobile: app header. */}
      <div className="hidden px-6 pt-6 lg:block">
        <div className="mx-auto max-w-7xl rounded-full bg-white"><SiteNav /></div>
      </div>

      <main className="mx-auto max-w-7xl px-5 pt-5 lg:px-6 lg:pt-10">
        <div className="lg:hidden"><AppHeader user={user} /></div>

        <div className="mt-6 lg:mt-0 lg:flex lg:items-end lg:justify-between lg:gap-10">
          <div>
            <p className="text-sm font-semibold text-slate-500">Discover</p>
            <h1 className="mt-1 text-4xl font-extrabold tracking-tightest sm:text-5xl">Find courses &amp; your people.</h1>
          </div>
          <label className="relative mt-5 block lg:mt-0 lg:w-96">
            <span className="sr-only">Search</span>
            <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Search courses, communities, events…"
              className="w-full rounded-full border-0 bg-white py-3.5 pl-11 pr-11 text-sm font-medium text-brand-navy shadow-sm ring-1 ring-slate-200 placeholder:text-slate-400 focus:ring-2 focus:ring-brand-navy"
            />
            {query && (
              <button type="button" onClick={() => setQuery('')} aria-label="Clear search" className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-slate-100 text-slate-500">
                <X size={14} />
              </button>
            )}
          </label>
        </div>

        <div className="mt-5">
          <CategoryChips categories={CATEGORIES} value={category} onChange={setCategory} />
        </div>

        {!filtering && <div className="mt-8"><Spotlight /></div>}

        {filtering && total === 0 && (
          <div className="mt-16 flex flex-col items-center text-center">
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-white text-slate-400 ring-1 ring-slate-200"><SearchX size={26} /></span>
            <h2 className="mt-4 text-lg font-extrabold">Nothing found</h2>
            <p className="mt-1 max-w-xs text-sm text-slate-500">Try a different word or pick another category.</p>
            <Button variant="secondary" size="sm" className="mt-5" onClick={() => { setQuery(''); setCategory('all') }}>Reset filters</Button>
          </div>
        )}

        {results.courses.length > 0 && (
          <Row id="courses" title="Popular courses" count={filtering ? results.courses.length : null}>
            <Scroller className="lg:mx-0 lg:grid lg:grid-cols-4 lg:overflow-visible lg:px-0">
              {results.courses.map(c => <CourseCard key={c.id} course={c} className="w-64 flex-shrink-0 snap-start lg:w-auto" />)}
            </Scroller>
          </Row>
        )}

        {results.opportunities.length > 0 && (
          <Row title="Trending opportunities" count={filtering ? results.opportunities.length : null}>
            <Scroller>{results.opportunities.map(o => <OpportunityCard key={o.id} item={o} />)}</Scroller>
          </Row>
        )}

        {results.communities.length > 0 && (
          <Row id="communities" title="Communities for you" count={filtering ? results.communities.length : null}>
            <Scroller className="lg:mx-0 lg:grid lg:grid-cols-3 lg:overflow-visible lg:px-0">
              {results.communities.map(c => (
                <div key={c.id} className="w-64 flex-shrink-0 snap-start lg:w-auto"><CommunityCard community={c} compact /></div>
              ))}
            </Scroller>
          </Row>
        )}

        {results.events.length > 0 && (
          <Row id="events" title="Coming up" count={filtering ? results.events.length : null}>
            <div className="grid gap-3 md:grid-cols-2">
              {results.events.map(e => <EventCard key={e.id} event={e} />)}
            </div>
          </Row>
        )}

        {!user && !filtering && (
          <Cover toneName="navy" icon="Sparkles" iconSize={48} className="mt-12 rounded-[2rem] px-6 py-10 sm:px-10">
            <div className="relative max-w-md">
              <h2 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">Get recommendations made for you.</h2>
              <p className="mt-2 text-sm text-white/70">Add your subjects and we’ll tailor courses, funding and communities to your profile.</p>
              <Button to="/register" variant="inverted" className="mt-6">Join for Free <ArrowRight size={14} /></Button>
            </div>
          </Cover>
        )}
      </main>

      <TabBar />
    </div>
  )
}
