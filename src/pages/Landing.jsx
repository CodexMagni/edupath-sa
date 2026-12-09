import { Link } from 'react-router-dom'
import {
  ArrowRight, BookOpen, Calculator, Compass, FileCheck2, GraduationCap, HeartHandshake, Quote, Users, Wallet,
} from 'lucide-react'
import { useI18n } from '../context/I18nContext'
import {
  ArrowLink, Emblem, FeaturedCarousel, GalleryNav, PhotoRows, Reveal, Wordmark,
} from '../components/gallery'
import { FEATURED_LEARNERS } from '../data/gallery'
import { STORIES } from '../data/discover'

const NAV_LINKS = [
  { id: 'home', label: 'Home' },
  { id: 'about', label: 'About Us' },
  { id: 'featured', label: 'Featured Learners' },
  { id: 'reviews', label: 'Reviews' },
  { id: 'community', label: 'Community' },
]

const STEPS = [
  { icon: Compass, title: 'Know your options', text: 'Add your marks and see the courses you qualify for, and the ones you are close to.' },
  { icon: GraduationCap, title: 'Choose a path', text: 'Start from the career you want. If you do not qualify yet, see the gap and the next-best route.' },
  { icon: Wallet, title: 'Plan the cost', text: 'Bursaries that are open now, NSFAS guidance and a planner for what your studies will cost.' },
  { icon: FileCheck2, title: 'Apply on time', text: 'Track every application and closing date, with reminders before deadlines.' },
]

const MORE_TOOLS = [
  { icon: Calculator, label: 'APS calculator' },
  { icon: BookOpen, label: 'Short courses' },
  { icon: HeartHandshake, label: 'Wellbeing support' },
  { icon: Users, label: 'Peer communities' },
]

// Small four-point stars drifting in the hero.
const SPARKS = [
  ['12%', '22%', 0], ['86%', '18%', 1.2], ['24%', '64%', 2.1], ['78%', '58%', 0.6], ['52%', '10%', 1.7],
]

function Spark({ x, y, delay }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="absolute h-4 w-4 animate-[twinkle_4s_ease-in-out_infinite] text-snow/30 motion-reduce:animate-none"
      style={{ left: x, top: y, animationDelay: `${delay}s` }}
      aria-hidden="true"
    >
      <path d="M12 0 C12.6 8 16 11.4 24 12 C16 12.6 12.6 16 12 24 C11.4 16 8 12.6 0 12 C8 11.4 11.4 8 12 0Z" fill="currentColor" />
    </svg>
  )
}

function LearnerCard({ learner, active }) {
  const [from, to] = learner.tone
  return (
    <article
      className={`rounded-[1.6rem] border p-5 text-center backdrop-blur-xl transition-[box-shadow,border-color,background] duration-700 ${active
        ? 'border-snow/15 bg-[linear-gradient(180deg,rgba(168,213,162,.16),rgba(15,15,16,.9)_70%)] shadow-[0_30px_80px_-30px_rgba(168,213,162,.55)]'
        : 'border-snow/10 bg-[#0f0f10]/90'}`}
    >
      {learner.photo ? (
        <img
          src={learner.photo}
          alt=""
          loading="lazy"
          decoding="async"
          draggable="false"
          className="mx-auto h-16 w-16 rounded-full object-cover object-[50%_18%] ring-2 ring-snow/10"
        />
      ) : (
        <div
          className="mx-auto flex h-16 w-16 items-center justify-center rounded-full font-serif text-2xl italic text-snow ring-2 ring-snow/10"
          style={{ background: `radial-gradient(circle at 30% 25%, ${to}, ${from})` }}
          aria-hidden="true"
        >
          {learner.initials}
        </div>
      )}
      <h3 className="mt-3 text-base font-medium text-ink">{learner.name}</h3>
      <p className="text-xs text-stone-500">{learner.handle}</p>
      <p className="mx-auto mt-3 line-clamp-3 min-h-[3.75rem] max-w-[15rem] text-[13px] leading-5 text-stone-600">{learner.bio}</p>
      <ul className="mt-4 flex justify-center gap-1.5">
        {learner.stats.map(([value, label]) => (
          <li key={label} className="rounded-full border border-snow/10 px-2.5 py-1 text-[11px] text-stone-500">
            <span className="font-medium text-ink">{value}</span> {label}
          </li>
        ))}
      </ul>
    </article>
  )
}

export default function Landing() {
  const { tr, lang, LANGUAGES } = useI18n()

  return (
    <div className="relative min-h-screen overflow-x-clip bg-page text-ink">
      <a href="#about" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-white">
        Skip to content
      </a>
      <GalleryNav links={NAV_LINKS} />

      {/* ── Hero ─────────────────────────────────────────────── */}
      <section id="home" className="relative mx-auto -mt-16 max-w-6xl scroll-mt-24 px-5 pb-10 pt-36 text-center sm:pt-44">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[560px] bg-spotlight" aria-hidden="true" />
        {SPARKS.map(([x, y, d]) => <Spark key={`${x}${y}`} x={x} y={y} delay={d} />)}

        <Reveal className="relative">
          <span className="inline-flex items-center gap-2 rounded-full border border-snow/10 bg-snow/5 px-3 py-1 text-[11px] text-stone-600 backdrop-blur">
            <span className="h-1.5 w-1.5 rounded-full bg-accent" />
            Free for every South African learner
          </span>
          <h1 className="mx-auto mt-6 max-w-3xl text-[2.6rem] font-normal leading-[1.05] tracking-tighter text-ink sm:text-6xl lg:text-[4.4rem]">
            {lang === 'en'
              ? <>Find your path, <span className="serif-accent">build your</span><br className="hidden sm:block" /> <span className="serif-accent">future</span> in this world</>
              : <span className="whitespace-pre-line">{tr('hero_title')}</span>}
          </h1>
          <p className="mx-auto mt-5 max-w-md text-sm leading-6 text-stone-500 sm:text-base">
            {tr('hero_sub')}
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link to="/register" className="btn-primary inline-flex items-center gap-2">
              Join for free <ArrowRight size={15} />
            </Link>
            <Link to="/explore" className="btn-secondary">Explore communities</Link>
          </div>
        </Reveal>
      </section>

      {/* ── Featured learners carousel ───────────────────────── */}
      <section id="featured" className="relative mx-auto max-w-6xl scroll-mt-24 px-3 pb-16" aria-labelledby="featured-title">
        <h2 id="featured-title" className="sr-only">Featured learners</h2>
        <Reveal>
          <FeaturedCarousel
            items={FEATURED_LEARNERS}
            interval={5000}
            renderCard={(learner, active) => <LearnerCard learner={learner} active={active} />}
          />
          <p className="mt-3 text-center text-[11px] text-stone-400">Illustrative learner profiles</p>
        </Reveal>
      </section>

      {/* ── Gallery: three endless rows ──────────────────────── */}
      <section aria-label="Learners gallery" className="relative pb-24">
        <PhotoRows />
      </section>

      {/* ── About ────────────────────────────────────────────── */}
      <section id="about" className="mx-auto max-w-6xl scroll-mt-24 px-5 pb-24">
        <Reveal className="grid gap-10 md:grid-cols-[1fr_1.3fr] md:items-end">
          <div>
            <p className="text-[11px] uppercase tracking-widest text-stone-500">(ep) About us</p>
            <h2 className="mt-4 text-4xl font-normal leading-[1.05] tracking-tighter sm:text-5xl">
              From your marks <span className="serif-accent">to your</span> first day.
            </h2>
          </div>
          <p className="max-w-md text-sm leading-6 text-stone-500 md:justify-self-end">
            EduPath SA was born from a simple idea: every learner deserves a clear way forward.
            Every course comes from a catalogue our team checks against official pages.
          </p>
        </Reveal>

        <div className="mt-12 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map(({ icon: Icon, title, text }, i) => (
            <Reveal key={title} delay={i * 80} className="group rounded-[1.6rem] border border-snow/10 bg-[#0f0f10] p-6 transition duration-500 hover:border-snow/20 hover:shadow-glow">
              <div className="flex items-center justify-between">
                <span className="flex h-10 w-10 items-center justify-center rounded-full border border-snow/10 text-stone-700 transition-colors group-hover:text-accent">
                  <Icon size={17} />
                </span>
                <span className="font-serif text-2xl italic text-stone-400">0{i + 1}</span>
              </div>
              <h3 className="mt-8 text-base font-medium">{title}</h3>
              <p className="mt-2 text-[13px] leading-5 text-stone-500">{text}</p>
            </Reveal>
          ))}
        </div>

        <Reveal className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-4">
          {[['26', 'Public universities'], ['50', 'Public TVET colleges'], [String(LANGUAGES.length), 'Languages in the app'], ['R0', 'Cost to join']].map(([value, label]) => (
            <div key={label} className="rounded-[1.4rem] border border-snow/10 px-5 py-5">
              <p className="font-serif text-4xl italic">{value}</p>
              <p className="mt-1 text-xs text-stone-500">{label}</p>
            </div>
          ))}
        </Reveal>
        <ul className="mt-6 flex flex-wrap gap-2">
          {MORE_TOOLS.map(({ icon: Icon, label }) => (
            <li key={label} className="inline-flex items-center gap-2 rounded-full border border-snow/10 px-3.5 py-1.5 text-xs text-stone-600">
              <Icon size={13} className="text-accent" /> {label}
            </li>
          ))}
        </ul>
      </section>

      {/* ── Reviews ──────────────────────────────────────────── */}
      <section id="reviews" className="mx-auto max-w-6xl scroll-mt-24 px-5 pb-24">
        <Reveal className="text-center">
          <p className="text-[11px] uppercase tracking-widest text-stone-500">Reviews</p>
          <h2 className="mt-4 text-4xl font-normal tracking-tighter sm:text-5xl">
            Real paths, <span className="serif-accent">real progress</span>
          </h2>
        </Reveal>
        <div className="mt-12 grid gap-3 md:grid-cols-3">
          {STORIES.map((story, i) => (
            <Reveal as="figure" key={story.id} delay={i * 90} className="flex flex-col rounded-[1.6rem] border border-snow/10 bg-[#0f0f10] p-6">
              <Quote size={22} className="text-stone-400" />
              <blockquote className="mt-4 flex-1 text-[15px] leading-7 text-stone-700">“{story.quote}”</blockquote>
              <figcaption className="mt-6 flex items-center gap-3 border-t border-snow/10 pt-4">
                <span className="flex h-9 w-9 items-center justify-center rounded-full border border-snow/10 font-serif text-lg italic">{story.name[0]}</span>
                <span>
                  <span className="block text-sm font-medium">{story.name}</span>
                  <span className="block text-xs text-stone-500">{story.role}</span>
                </span>
              </figcaption>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ── Join the community ───────────────────────────────── */}
      <section id="community" className="mx-auto max-w-6xl scroll-mt-24 px-5 pb-16">
        <Reveal className="grid items-center gap-10 md:grid-cols-2">
          <div>
            <p className="text-sm text-stone-600"><span className="font-serif italic text-stone-500">(ep)</span> Get started</p>
            <Emblem className="mt-6" />
          </div>
          <div className="md:text-right">
            <p className="font-serif text-3xl italic text-stone-500">Let’s start</p>
            <h2 className="mt-2 text-5xl font-normal leading-[0.95] tracking-tighter sm:text-7xl">
              Join the<br /><span className="serif-accent text-6xl sm:text-8xl">Community</span>
            </h2>
            <div className="mt-8 flex flex-wrap items-center gap-6 md:justify-end">
              <Link to="/explore" className="text-sm text-stone-500 transition-colors hover:text-ink">Explore first</Link>
              <ArrowLink to="/register">Join for free</ArrowLink>
            </div>
          </div>
        </Reveal>
        <div className="mt-14 flex justify-between border-b border-snow/10 pb-3 text-[11px] text-stone-400">
          <span>• Built for South African learners</span>
          <span>• {LANGUAGES.length} languages</span>
        </div>
      </section>

      {/* ── Footer ───────────────────────────────────────────── */}
      <footer className="mx-auto grid max-w-6xl gap-3 px-5 pb-10 md:grid-cols-[1.6fr_1fr]">
        <div className="relative flex min-h-[260px] flex-col justify-between overflow-hidden rounded-[1.6rem] border border-snow/10 bg-[#0f0f10] p-6">
          <span className="pointer-events-none absolute -bottom-10 right-4 select-none font-serif text-[10rem] italic leading-none text-snow/[.03]" aria-hidden="true">ep</span>
          <div>
            <Wordmark />
            <p className="mt-4 max-w-xs text-[13px] leading-5 text-stone-500">
              We help South African learners find a study path, fund it and meet the people walking it with them.
            </p>
          </div>
          <div className="relative mt-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <p className="text-[11px] text-stone-400">© {new Date().getFullYear()} EduPath SA · DataFyre</p>
            <nav aria-label="Footer" className="flex max-w-xs flex-wrap gap-1.5 sm:justify-end">
              {[['Home', '#home'], ['About Us', '#about'], ['Reviews', '#reviews'], ['Featured', '#featured']].map(([label, href]) => (
                <a key={label} href={href} className="rounded-full border border-snow/10 px-3 py-1 text-[11px] text-stone-600 transition-colors hover:bg-snow/5 hover:text-ink">{label}</a>
              ))}
              <Link to="/explore" className="rounded-full border border-snow/10 px-3 py-1 text-[11px] text-stone-600 transition-colors hover:bg-snow/5 hover:text-ink">Explore</Link>
            </nav>
          </div>
        </div>
        <div className="flex flex-col justify-between rounded-[1.6rem] border border-snow/10 bg-[#0f0f10] p-6">
          <div>
            <p className="text-base">Start your<br /><span className="font-serif text-xl italic">journey today</span></p>
            <p className="mt-3 text-[13px] leading-5 text-stone-500">Free to join. Takes two minutes.</p>
          </div>
          <div className="mt-8 space-y-2">
            <Link to="/register" className="btn-primary flex items-center justify-between">
              Create your account <ArrowRight size={15} />
            </Link>
            <Link to="/login" className="btn-secondary block text-center">I already have an account</Link>
            <p className="pt-2 text-[11px] leading-4 text-stone-400">
              Recommendations are guidance only. Confirm requirements and funding with the institution or funder.
            </p>
          </div>
        </div>
      </footer>
    </div>
  )
}
