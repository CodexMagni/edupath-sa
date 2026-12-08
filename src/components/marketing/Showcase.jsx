// Landing showcase pieces: numbered gradient panels with phone mock-ups, and
// immersive dark event "invite" cards with an RSVP control.
import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Calculator, CalendarDays, Check, CheckCircle2, Clock, FileText, Heart, ListChecks, MapPin, Sparkles, Wallet2,
} from 'lucide-react'

/* ─── Phone mock-up ─────────────────────────────────── */
export function PhoneMock({ children, className = '', tilt = 0 }) {
  return (
    <div
      className={`relative w-[178px] rounded-[2.1rem] bg-night p-[7px] shadow-[0_30px_60px_-20px_rgba(20,18,28,.55)] ring-1 ring-white/20 ${className}`}
      style={{ transform: `rotate(${tilt}deg)` }}
      aria-hidden="true"
    >
      <div className="relative h-[352px] overflow-hidden rounded-[1.7rem] bg-white">
        <div className="absolute left-1/2 top-2 z-10 h-[18px] w-[62px] -translate-x-1/2 rounded-full bg-night" />
        <div className="flex items-center justify-between px-4 pt-2.5 text-[8px] font-bold text-ink">
          <span>09:41</span><span className="tracking-tighter">●●● ▮</span>
        </div>
        <div className="px-3 pt-4">{children}</div>
      </div>
    </div>
  )
}

function Sticker({ children, className = '', tilt = -8 }) {
  return (
    <span
      className={`float-slow absolute z-20 inline-flex items-center gap-1.5 rounded-2xl bg-white px-3 py-2 text-xs font-extrabold text-ink shadow-float ${className}`}
      style={{ '--tilt': `${tilt}deg` }}
      aria-hidden="true"
    >
      {children}
    </span>
  )
}

/* Screens shown inside the phones: small, static previews of real app screens */
function ApsScreen() {
  const rows = [['Mathematics', 78], ['Physical Sciences', 72], ['English HL', 81], ['Life Sciences', 66]]
  return (
    <div>
      <p className="text-[9px] font-bold uppercase tracking-wider text-accent">Indicative APS</p>
      <p className="mt-1 text-4xl font-extrabold tracking-tightest text-ink">34</p>
      <p className="text-[9px] text-stone-500">Best 6 + half Life Orientation</p>
      <div className="mt-4 space-y-2.5">
        {rows.map(([name, mark]) => (
          <div key={name}>
            <div className="flex justify-between text-[9px] font-semibold text-ink"><span>{name}</span><span>{mark}%</span></div>
            <div className="mt-1 h-1.5 rounded-full bg-stone-150">
              <div className="h-1.5 rounded-full bg-sunset" style={{ width: `${mark}%` }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function MatchScreen() {
  return (
    <div className="space-y-2">
      <p className="text-[9px] font-bold uppercase tracking-wider text-accent">Your matches</p>
      {[['BSc Computer Science', 'Qualifies', 'bg-emerald-100 text-emerald-800'], ['BEng Electrical', 'Close', 'bg-amber-100 text-amber-800'], ['Dip. IT', 'Qualifies', 'bg-emerald-100 text-emerald-800']].map(([name, status, style]) => (
        <div key={name} className="rounded-xl border border-stone-200 p-2">
          <span className={`rounded-full px-1.5 py-0.5 text-[7px] font-bold ${style}`}>{status}</span>
          <p className="mt-1 text-[10px] font-extrabold leading-tight text-ink">{name}</p>
          <p className="text-[8px] text-stone-500">APS 34 / 30 · Maths 78 / 70</p>
        </div>
      ))}
    </div>
  )
}

function FundingScreen() {
  return (
    <div className="space-y-2">
      <p className="text-[9px] font-bold uppercase tracking-wider text-accent">Funding for you</p>
      <div className="rounded-xl bg-sunset-deep p-3 text-white">
        <p className="text-[8px] font-bold uppercase opacity-80">Open now</p>
        <p className="text-xs font-extrabold leading-tight">NSFAS bursary</p>
        <p className="mt-1 text-[8px] opacity-90">Closes 31 Jan · last checked this week</p>
      </div>
      {['Engineering bursary', 'Teaching bursary'].map(name => (
        <div key={name} className="flex items-center gap-2 rounded-xl border border-stone-200 p-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-brand-cream text-accent"><Wallet2 size={11} /></span>
          <span className="text-[9px] font-bold text-ink">{name}</span>
        </div>
      ))}
    </div>
  )
}

function TrackerScreen() {
  const rows = [['University of Pretoria', 'Submitted', 'text-emerald-700'], ['Wits', 'In progress', 'text-amber-700'], ['Tshwane TVET', 'Not started', 'text-stone-500']]
  return (
    <div className="space-y-2">
      <p className="text-[9px] font-bold uppercase tracking-wider text-accent">Applications</p>
      {rows.map(([name, status, color]) => (
        <div key={name} className="rounded-xl border border-stone-200 p-2">
          <p className="text-[10px] font-extrabold text-ink">{name}</p>
          <p className={`text-[8px] font-bold ${color}`}>● {status}</p>
        </div>
      ))}
      <div className="rounded-xl bg-night p-2 text-[8px] font-semibold text-white">3 documents ready · 1 to upload</div>
    </div>
  )
}

const PANELS = [
  { n: '01', title: 'Know your APS in seconds', screen: <ApsScreen />, sticker: <><Calculator size={14} className="text-accent" /> APS 34</>, tilt: -6, light: false },
  { n: '02', title: 'Matched to real, verified courses', screen: <MatchScreen />, sticker: <><CheckCircle2 size={14} className="text-emerald-600" /> Qualifies</>, tilt: 4, light: false },
  { n: '03', title: 'Funding that fits your path', screen: <FundingScreen />, sticker: <><Heart size={14} className="fill-accent text-accent" /> +1 bursary</>, tilt: -4, light: true },
  { n: '04', title: 'Track every application', screen: <TrackerScreen />, sticker: <><ListChecks size={14} className="text-accent" /> Submitted</>, tilt: 6, light: false },
]

export function NumberedPanels() {
  return (
    <div className="no-scrollbar -mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-4 lg:mx-0 lg:grid lg:grid-cols-4 lg:overflow-visible lg:px-0">
      {PANELS.map(panel => (
        <article
          key={panel.n}
          className={`relative flex h-[500px] w-[280px] flex-shrink-0 snap-start flex-col overflow-hidden rounded-[2rem] p-6 lg:w-auto ${panel.light ? 'bg-white ring-1 ring-stone-200' : 'bg-sunset'}`}
        >
          <h3 className={`relative z-10 text-[1.6rem] font-extrabold leading-[1.1] tracking-tighter ${panel.light ? 'text-ink' : 'text-white'}`}>
            {panel.title}
          </h3>
          {!panel.light && <div className="absolute -bottom-24 -right-16 h-64 w-64 rounded-full bg-white/15" aria-hidden="true" />}
          {panel.light && <div className="absolute -bottom-20 -left-16 h-64 w-64 rounded-full bg-sunset opacity-90" aria-hidden="true" />}
          <div className="relative mt-auto flex justify-center">
            <PhoneMock tilt={panel.tilt}>{panel.screen}</PhoneMock>
            <Sticker className={panel.n === '02' || panel.n === '04' ? '-left-2 top-32' : '-right-2 top-40'} tilt={panel.tilt * -1.5}>
              {panel.sticker}
            </Sticker>
          </div>
          <span
            className={`absolute bottom-5 ${panel.n === '01' || panel.n === '03' ? 'left-5' : 'right-5'} z-20 rounded-2xl px-3 py-1 text-5xl font-extrabold tracking-tightest shadow-float ${panel.light ? 'bg-ink text-white' : 'bg-white text-accent'}`}
            aria-hidden="true"
          >
            {panel.n}
          </span>
        </article>
      ))}
    </div>
  )
}

/* ─── Event invite cards ────────────────────────────── */
const ART = [
  'radial-gradient(90% 70% at 20% 10%, #ff2e7e 0%, transparent 60%), radial-gradient(80% 60% at 90% 80%, #ff7a3d 0%, transparent 60%), #2b1a3d',
  'radial-gradient(90% 70% at 80% 10%, #6d4aff 0%, transparent 60%), radial-gradient(80% 60% at 10% 90%, #2fbf9b 0%, transparent 60%), #14121c',
  'radial-gradient(90% 70% at 30% 20%, #ffb238 0%, transparent 60%), radial-gradient(80% 60% at 90% 90%, #ff2e7e 0%, transparent 60%), #3a1426',
  'radial-gradient(90% 70% at 70% 0%, #2f6fe4 0%, transparent 60%), radial-gradient(80% 60% at 0% 100%, #6d4aff 0%, transparent 60%), #101226',
]

const RSVP = [['going', 'Going'], ['not', 'Not going'], ['maybe', 'Maybe']]

function InviteCard({ event, index }) {
  const [rsvp, setRsvp] = useState(null)
  const initials = ['TM', 'LN', 'SK', 'AZ']
  return (
    <article
      className="relative flex h-[440px] w-[290px] flex-shrink-0 snap-start flex-col overflow-hidden rounded-[2rem] p-5 text-white ring-1 ring-white/10"
      style={{ background: ART[index % ART.length] }}
    >
      <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-black/70 to-transparent" aria-hidden="true" />
      <div className="relative flex items-center justify-between">
        <span className="glass inline-flex items-center gap-1.5 px-3 py-1 text-[11px] font-bold">
          <Sparkles size={12} /> Free · {event.mode === 'Online' ? 'Online' : 'In person'}
        </span>
        <span className="text-[11px] font-semibold text-white/80">{event.spots} spots</span>
      </div>

      <div className="relative mt-auto text-center">
        <div className="mb-4 flex justify-center -space-x-2" aria-hidden="true">
          {initials.map((item, i) => (
            <span key={item} className={`flex h-8 w-8 items-center justify-center rounded-full text-[10px] font-extrabold ring-2 ring-night ${['bg-brand-pink', 'bg-brand-blue', 'bg-brand-orange', 'bg-emerald-500'][i]}`}>
              {item}
            </span>
          ))}
        </div>
        <h3 className="text-[1.65rem] font-extrabold leading-[1.1] tracking-tighter">{event.title}</h3>
        <p className="mt-3 flex items-center justify-center gap-1.5 text-sm font-semibold text-white/90">
          <CalendarDays size={14} /> {event.day} {event.month} · <Clock size={14} /> {event.time}
        </p>
        <p className="mt-1 flex items-center justify-center gap-1.5 text-sm text-white/75"><MapPin size={14} /> {event.mode}</p>

        <div className="glass mt-5 grid grid-cols-3 gap-1 p-1" role="group" aria-label={`RSVP to ${event.title}`}>
          {RSVP.map(([key, label]) => (
            <button
              key={key}
              type="button"
              aria-pressed={rsvp === key}
              onClick={() => setRsvp(current => (current === key ? null : key))}
              className={`flex flex-col items-center gap-0.5 rounded-xl py-2 text-[11px] font-bold transition-colors ${rsvp === key ? 'bg-white text-ink' : 'text-white hover:bg-white/10'}`}
            >
              {key === 'going' ? <Check size={14} /> : key === 'not' ? <span aria-hidden="true">✕</span> : <span aria-hidden="true">?</span>}
              {label}
            </button>
          ))}
        </div>
        {rsvp && (
          <p className="mt-2 text-[11px] text-white/80">
            <Link to="/register" className="font-bold underline">Join free</Link> to save your RSVP.
          </p>
        )}
      </div>
    </article>
  )
}

export function EventInvites({ events }) {
  return (
    <div className="no-scrollbar -mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-5 px-5 pb-2 md:-mx-12 md:scroll-px-12 md:px-12">
      {events.map((event, index) => <InviteCard key={event.id} event={event} index={index} />)}
      <Link
        to="/events"
        className="flex h-[440px] w-[200px] flex-shrink-0 snap-start flex-col items-center justify-center gap-3 rounded-[2rem] border border-dashed border-white/25 text-sm font-bold text-white/80 hover:bg-white/5"
      >
        <FileText size={22} /> See all events
      </Link>
    </div>
  )
}
