// Building blocks for the dark "gallery" landing page.
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, ChevronLeft, ChevronRight, Menu, X } from 'lucide-react'
import { GALLERY_PHOTOS, PLACEHOLDER_TONES } from '../../data/gallery'

export function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReduced(query.matches)
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])
  return reduced
}

// ── Wordmark: "edu" in sans, "path" in italic serif ──────────────────────────
export function Wordmark({ className = '' }) {
  return (
    <Link to="/" aria-label="EduPath SA home" className={`inline-flex items-baseline text-[19px] text-ink ${className}`}>
      <span className="font-semibold tracking-tight">edu</span>
      <span className="font-serif text-[22px] italic">path</span>
      <span className="ml-1 text-[10px] font-medium uppercase tracking-widest text-stone-500">SA</span>
    </Link>
  )
}

// ── Fade sections in as they enter the viewport ─────────────────────────────
export function Reveal({ as: Tag = 'div', className = '', delay = 0, children, ...rest }) {
  const ref = useRef(null)
  const [shown, setShown] = useState(false)
  useEffect(() => {
    const node = ref.current
    if (!node) return
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setShown(true); observer.disconnect() }
    }, { rootMargin: '0px 0px -10% 0px' })
    observer.observe(node)
    return () => observer.disconnect()
  }, [])
  return (
    <Tag
      ref={ref}
      className={`transition duration-700 ease-out motion-reduce:transition-none ${shown ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0 motion-reduce:translate-y-0 motion-reduce:opacity-100'} ${className}`}
      style={{ transitionDelay: `${delay}ms` }}
      {...rest}
    >
      {children}
    </Tag>
  )
}

// ── Floating navigation with active-section indicator ───────────────────────
export function GalleryNav({ links }) {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(links[0]?.id)

  useEffect(() => {
    const sections = links.map(link => document.getElementById(link.id)).filter(Boolean)
    const observer = new IntersectionObserver(entries => {
      const visible = entries.filter(entry => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0]
      if (visible) setActive(visible.target.id)
    }, { rootMargin: '-40% 0px -50% 0px', threshold: [0, 0.25, 0.5] })
    sections.forEach(section => observer.observe(section))
    return () => observer.disconnect()
  }, [links])

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    const onKey = event => { if (event.key === 'Escape') setOpen(false) }
    window.addEventListener('keydown', onKey)
    return () => { document.body.style.overflow = ''; window.removeEventListener('keydown', onKey) }
  }, [open])

  const linkCls = id =>
    `rounded-full px-3 py-1.5 text-[13px] transition-colors duration-200 ${active === id
      ? 'bg-snow/10 text-ink ring-1 ring-snow/10'
      : 'text-stone-500 hover:text-ink'}`

  return (
    <header className="sticky top-3 z-40 mx-auto w-full max-w-6xl px-3 sm:top-4">
      <nav
        aria-label="Main"
        className="flex items-center justify-between gap-4 rounded-full border border-snow/10 bg-[#0b0b0c]/85 py-2 pl-5 pr-2 backdrop-blur-xl"
      >
        <Wordmark />
        <ul className="hidden items-center gap-1 lg:flex">
          {links.map(link => (
            <li key={link.id}>
              <a href={`#${link.id}`} className={linkCls(link.id)} aria-current={active === link.id ? 'true' : undefined}>
                {link.label}
              </a>
            </li>
          ))}
        </ul>
        <div className="flex items-center gap-1">
          <Link to="/register" className="hidden rounded-full px-3 py-1.5 text-[13px] text-stone-500 transition-colors hover:text-ink sm:inline-flex">
            Sign up
          </Link>
          <Link to="/login" className="hidden rounded-full border border-snow/15 px-4 py-1.5 text-[13px] text-ink transition-colors hover:bg-snow/10 sm:inline-flex">
            Log in
          </Link>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="flex h-9 w-9 items-center justify-center rounded-full text-ink hover:bg-snow/10 lg:hidden"
            aria-label="Open menu"
            aria-expanded={open}
          >
            <Menu size={18} />
          </button>
        </div>
      </nav>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <button className="absolute inset-0 bg-black/70 backdrop-blur-sm" aria-label="Close menu" onClick={() => setOpen(false)} />
          <div className="absolute inset-x-3 top-3 rounded-3xl border border-snow/10 bg-[#0d0d0e] p-5">
            <div className="flex items-center justify-between">
              <Wordmark />
              <button onClick={() => setOpen(false)} className="flex h-9 w-9 items-center justify-center rounded-full text-ink hover:bg-snow/10" aria-label="Close menu">
                <X size={18} />
              </button>
            </div>
            <ul className="mt-4 flex flex-col">
              {links.map(link => (
                <li key={link.id}>
                  <a
                    href={`#${link.id}`}
                    onClick={() => setOpen(false)}
                    className={`block rounded-2xl px-3 py-3 text-base ${active === link.id ? 'bg-snow/5 text-ink' : 'text-stone-600'}`}
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <Link to="/register" className="btn-secondary text-center">Sign up</Link>
              <Link to="/login" className="btn-primary text-center">Log in</Link>
            </div>
          </div>
        </div>
      )}
    </header>
  )
}

// ── Featured learner carousel ────────────────────────────────────────────────
// Centre card is emphasised; arrows, swipe/drag and keyboard move it; it rotates
// on its own every `interval` ms and pauses while hovered, focused or dragged.
export function FeaturedCarousel({ items, interval = 5000, renderCard }) {
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const [holdUntil, setHoldUntil] = useState(0)
  const drag = useRef(null)
  const reduced = usePrefersReducedMotion()
  const count = items.length

  const go = useCallback(step => setIndex(current => (current + step + count) % count), [count])
  const userGo = step => { go(step); setHoldUntil(Date.now() + interval * 2) }

  useEffect(() => {
    if (reduced || paused || count < 2) return
    const timer = setInterval(() => {
      if (Date.now() >= holdUntil) go(1)
    }, interval)
    return () => clearInterval(timer)
  }, [reduced, paused, count, interval, holdUntil, go])

  const onPointerDown = event => {
    drag.current = { x: event.clientX, id: event.pointerId }
    setPaused(true)
  }
  const onPointerUp = event => {
    if (!drag.current) return
    const dx = event.clientX - drag.current.x
    drag.current = null
    setPaused(false)
    if (Math.abs(dx) > 40) userGo(dx < 0 ? 1 : -1)
  }

  // Signed distance from the active card, wrapped so the ring has no ends.
  const offsetOf = i => {
    let offset = i - index
    if (offset > count / 2) offset -= count
    if (offset < -count / 2) offset += count
    return offset
  }

  return (
    <div
      className="relative"
      role="region"
      aria-roledescription="carousel"
      aria-label="Featured learners"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      onKeyDown={event => {
        if (event.key === 'ArrowLeft') userGo(-1)
        if (event.key === 'ArrowRight') userGo(1)
      }}
    >
      <div
        className="relative mx-auto h-[300px] touch-pan-y select-none overflow-hidden sm:h-[310px]"
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={() => { drag.current = null; setPaused(false) }}
      >
        {items.map((item, i) => {
          const offset = offsetOf(i)
          const visible = Math.abs(offset) <= 1
          return (
            <div
              key={item.id}
              aria-hidden={offset !== 0}
              className="absolute left-1/2 top-1/2 w-[272px] transition-[transform,opacity,filter] duration-700 ease-[cubic-bezier(.22,.61,.36,1)] motion-reduce:transition-none sm:w-[292px]"
              style={{
                transform: `translate(-50%, -50%) translateX(calc(${offset} * min(105%, 31vw))) scale(${offset === 0 ? 1 : 0.9})`,
                opacity: visible ? (offset === 0 ? 1 : 0.45) : 0,
                filter: offset === 0 ? 'none' : 'saturate(.6)',
                zIndex: 10 - Math.abs(offset),
                pointerEvents: visible ? 'auto' : 'none',
              }}
              onClick={() => offset !== 0 && userGo(offset)}
            >
              {renderCard(item, offset === 0)}
            </div>
          )
        })}
      </div>

      <button
        type="button"
        onClick={() => userGo(-1)}
        className="absolute left-1 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-snow/15 bg-[#0b0b0c]/80 text-ink backdrop-blur transition hover:bg-snow/10 sm:left-4"
        aria-label="Previous learner"
      >
        <ChevronLeft size={18} />
      </button>
      <button
        type="button"
        onClick={() => userGo(1)}
        className="absolute right-1 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-snow/15 bg-[#0b0b0c]/80 text-ink backdrop-blur transition hover:bg-snow/10 sm:right-4"
        aria-label="Next learner"
      >
        <ChevronRight size={18} />
      </button>

      <div className="mt-5 flex justify-center gap-1.5" role="tablist" aria-label="Choose a learner">
        {items.map((item, i) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={i === index}
            aria-label={item.name}
            onClick={() => { setIndex(i); setHoldUntil(Date.now() + interval * 2) }}
            className={`h-1.5 rounded-full transition-all duration-500 ${i === index ? 'w-6 bg-ink' : 'w-1.5 bg-stone-300 hover:bg-stone-400'}`}
          />
        ))}
      </div>
      <p className="sr-only" aria-live="polite">{items[index]?.name}</p>
    </div>
  )
}

// ── Three endlessly moving photo rows ────────────────────────────────────────
function PhotoTile({ item, index, eager }) {
  if (item.src) {
    return (
      <figure className="group relative h-full w-full overflow-hidden rounded-[1.25rem] bg-stone-100 ring-1 ring-snow/5">
        <img
          src={item.src}
          alt={item.alt || ''}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          draggable="false"
          style={{ objectPosition: item.position || '50% 20%' }}
          className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]"
        />
      </figure>
    )
  }
  const [from, to] = item.tone
  return (
    <div
      className="group relative h-full w-full overflow-hidden rounded-[1.25rem] ring-1 ring-snow/5"
      style={{ background: `radial-gradient(120% 90% at 30% 20%, ${to} 0%, ${from} 60%, #0a0a0b 100%)` }}
      aria-hidden="true"
    >
      <div
        className="absolute inset-0 transition-transform duration-700 ease-out group-hover:scale-110"
        style={{ background: `radial-gradient(40% 35% at ${30 + (index * 17) % 45}% ${35 + (index * 23) % 35}%, rgba(255,255,255,.16), transparent 70%)` }}
      />
      <span className="absolute bottom-3 left-3 font-serif text-sm italic text-snow/40">
        Plate {String(index + 1).padStart(2, '0')}
      </span>
    </div>
  )
}

function MarqueeRow({ items, direction, duration, offset }) {
  // Repeat the row until it is comfortably wider than any screen, then render it
  // twice: the track slides by exactly half its width, so the loop has no seam.
  const filled = []
  // 16 tiles of 192px cover a 3000px-wide screen.
  while (filled.length < 16) filled.push(...items)
  const track = [...filled, ...filled]

  return (
    <div className="group/row edge-fade overflow-hidden py-1.5 motion-reduce:overflow-x-auto motion-reduce:no-scrollbar">
      <div
        className="flex w-max will-change-transform group-hover/row:[animation-play-state:paused] motion-reduce:![animation:none]"
        style={{ animation: `${direction === 'ltr' ? 'marquee-ltr' : 'marquee-rtl'} ${duration}s linear infinite` }}
      >
        {track.map((item, i) => (
          <div
            key={i}
            className="h-32 w-32 flex-shrink-0 pr-2.5 sm:h-40 sm:w-40 sm:pr-3 lg:h-48 lg:w-48"
            aria-hidden={i >= filled.length ? 'true' : undefined}
          >
            <PhotoTile item={item} index={(i + offset) % (PLACEHOLDER_TONES.length)} eager={i < 4} />
          </div>
        ))}
      </div>
    </div>
  )
}

export function PhotoRows() {
  const source = GALLERY_PHOTOS.length
    ? GALLERY_PHOTOS
    : PLACEHOLDER_TONES.map(tone => ({ tone }))
  // Spread the collection across three rows (1st, 4th, 7th … photo in row one).
  const rows = [0, 1, 2].map(r => source.filter((_, i) => i % 3 === r))
    .map((row, r) => (row.length ? row : source))
  const settings = [
    { direction: 'ltr', duration: 70 },
    { direction: 'rtl', duration: 58 },
    { direction: 'ltr', duration: 84 },
  ]
  return (
    <div className="relative" aria-label="Photo gallery" role="group">
      <style>{`
        @keyframes marquee-ltr { from { transform: translate3d(-50%,0,0) } to { transform: translate3d(0,0,0) } }
        @keyframes marquee-rtl { from { transform: translate3d(0,0,0) } to { transform: translate3d(-50%,0,0) } }
      `}</style>
      <div className="space-y-1.5 sm:space-y-2">
        {rows.map((row, r) => (
          <MarqueeRow key={r} items={row} offset={r * 5} {...settings[r]} />
        ))}
      </div>
    </div>
  )
}

// ── Circular brand stamp ─────────────────────────────────────────────────────
export function Emblem({ className = '' }) {
  return (
    <div className={`relative h-36 w-36 ${className}`} aria-hidden="true">
      <svg viewBox="0 0 160 160" className="absolute inset-0 h-full w-full animate-[spin_28s_linear_infinite] motion-reduce:animate-none">
        <defs>
          <path id="emblem-ring" d="M80,80 m-62,0 a62,62 0 1,1 124,0 a62,62 0 1,1 -124,0" />
        </defs>
        <circle cx="80" cy="80" r="76" fill="none" stroke="rgba(255,255,255,.12)" />
        <circle cx="80" cy="80" r="48" fill="none" stroke="rgba(255,255,255,.08)" />
        <text fill="rgba(255,255,255,.45)" fontSize="10.5" fontFamily="Inter, sans-serif">
          <textPath href="#emblem-ring" textLength="384" lengthAdjust="spacing">FIND YOUR PATH • BUILD YOUR FUTURE • </textPath>
        </text>
      </svg>
      <span className="absolute inset-0 flex items-center justify-center font-serif text-4xl italic text-ink">ep</span>
    </div>
  )
}

export function ArrowLink({ to, href, children, className = '' }) {
  const inner = (
    <>
      <span className="underline decoration-snow/30 underline-offset-4 transition-colors group-hover:decoration-snow">{children}</span>
      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-ink text-white transition-transform duration-300 group-hover:translate-x-1">
        <ArrowRight size={15} />
      </span>
    </>
  )
  const cls = `group inline-flex items-center gap-3 text-sm text-ink ${className}`
  return to ? <Link to={to} className={cls}>{inner}</Link> : <a href={href} className={cls}>{inner}</a>
}
