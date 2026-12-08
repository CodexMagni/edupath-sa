// Original illustrated "group selfie" of South African students for the landing
// hero. Pure SVG, so it scales, stays crisp and costs no image download.
// Each character is drawn around its own origin (0,0 = centre of the face).

const MOUTH = '#4a1520'

function shade(hex, amount) {
  const value = parseInt(hex.slice(1), 16)
  const channel = shift => Math.max(0, Math.min(255, ((value >> shift) & 255) + amount))
  return `#${[16, 8, 0].map(shift => channel(shift).toString(16).padStart(2, '0')).join('')}`
}

function HairBack({ style, color }) {
  if (style === 'afro') {
    return (
      <g fill={color}>
        <ellipse cx="0" cy="-34" rx="98" ry="84" />
        {[-80, -48, -14, 22, 56, 84].map((x, i) => (
          <circle key={x} cx={x} cy={-78 + (i % 2) * 14 - Math.abs(x) * 0.12} r="34" />
        ))}
      </g>
    )
  }
  if (style === 'long') {
    return <path d="M-84 -40 C-92 -110 92 -110 84 -40 L90 120 C60 140 -60 140 -90 120 Z" fill={color} />
  }
  if (style === 'buns') {
    return (
      <g fill={color}>
        <circle cx="-50" cy="-84" r="28" />
        <circle cx="50" cy="-84" r="28" />
      </g>
    )
  }
  return null
}

function HairFront({ style, color, accent }) {
  switch (style) {
    case 'afro':
      return <path d="M-64 -14 C-60 -52 -30 -64 0 -60 C30 -64 60 -52 64 -14 C50 -40 26 -44 0 -42 C-26 -44 -50 -40 -64 -14Z" fill={color} />
    case 'curly':
      return (
        <g fill={color}>
          <path d="M-66 -6 C-74 -70 -34 -96 2 -94 C44 -94 76 -66 66 -6 C58 -36 30 -50 0 -50 C-30 -50 -58 -36 -66 -6Z" />
          {[-56, -36, -14, 10, 32, 54].map((x, i) => (
            <circle key={x} cx={x} cy={-74 + Math.abs(x) * 0.42 - (i % 2) * 6} r="19" />
          ))}
        </g>
      )
    case 'long':
      return <path d="M-66 10 C-74 -62 -30 -96 6 -94 C46 -94 76 -60 66 8 C56 -26 34 -46 -2 -50 C-20 -36 -44 -18 -66 10Z" fill={color} />
    case 'buns':
      return <path d="M-64 -8 C-68 -70 -30 -92 2 -92 C40 -92 70 -68 64 -8 C54 -36 30 -50 0 -50 C-30 -50 -54 -36 -64 -8Z" fill={color} />
    case 'cap':
      return (
        <g>
          <path d="M-68 -16 C-68 -96 68 -96 68 -16 Z" fill={accent} />
          <path d="M-10 -22 C20 -32 84 -34 110 -18 C84 -8 30 -8 -10 -22Z" fill={shade(accent, -40)} />
          <circle cx="0" cy="-78" r="6" fill={shade(accent, -40)} />
          <path d="M-64 -16 C-62 -4 -58 4 -54 10" stroke={color} strokeWidth="10" strokeLinecap="round" fill="none" />
        </g>
      )
    default:
      return <path d="M-64 -6 C-70 -72 -30 -98 4 -96 C48 -96 72 -62 64 -4 C56 -30 40 -50 10 -52 C-20 -50 -50 -40 -64 -6Z" fill={color} />
  }
}

function Character({ x, y, scale = 1, skin, hair, hairColor, shirt, accent = '#ff2e7e', glasses, tilt = 0 }) {
  const dark = shade(skin, -38)
  return (
    <g transform={`translate(${x} ${y}) scale(${scale}) rotate(${tilt})`}>
      {/* body */}
      <path d="M-128 270 C-124 150 -74 112 0 112 C74 112 124 150 128 270 Z" fill={shirt} />
      <path d="M-34 112 C-20 138 20 138 34 112" fill={shade(shirt, -30)} />
      <rect x="-22" y="52" width="44" height="72" rx="20" fill={dark} />
      <HairBack style={hair} color={hairColor} />
      {/* ears and head */}
      <ellipse cx="-62" cy="8" rx="13" ry="17" fill={dark} />
      <ellipse cx="62" cy="8" rx="13" ry="17" fill={dark} />
      <ellipse cx="0" cy="0" rx="62" ry="72" fill={skin} />
      {/* cheeks */}
      <circle cx="-38" cy="30" r="12" fill="#ff5d8a" opacity="0.22" />
      <circle cx="38" cy="30" r="12" fill="#ff5d8a" opacity="0.22" />
      {/* eyes */}
      {[-24, 24].map(ex => (
        <g key={ex}>
          <ellipse cx={ex} cy="-2" rx="16" ry="19" fill="#fff" />
          <circle cx={ex + 2} cy="1" r="10.5" fill="#3a2418" />
          <circle cx={ex - 2} cy="-4" r="3.6" fill="#fff" />
        </g>
      ))}
      {/* eyebrows */}
      <path d="M-42 -32 Q-26 -44 -10 -34" stroke={hairColor} strokeWidth="7" strokeLinecap="round" fill="none" />
      <path d="M10 -34 Q26 -44 42 -32" stroke={hairColor} strokeWidth="7" strokeLinecap="round" fill="none" />
      {/* nose and smile */}
      <path d="M-6 20 Q0 28 6 20" stroke={dark} strokeWidth="4" strokeLinecap="round" fill="none" />
      <path d="M-26 36 Q0 74 26 36 Q0 44 -26 36Z" fill={MOUTH} />
      <path d="M-21 38.5 Q0 45 21 38.5 L19 44 Q0 50 -19 44Z" fill="#fff" />
      {glasses && (
        <g fill="none" stroke={glasses} strokeWidth="5.5">
          <rect x="-46" y="-24" width="40" height="40" rx="14" />
          <rect x="6" y="-24" width="40" height="40" rx="14" />
          <path d="M-6 -6 Q0 -10 6 -6" />
        </g>
      )}
      <HairFront style={hair} color={hairColor} accent={accent} />
    </g>
  )
}

function PeaceHand({ x, y, skin, sleeve, tilt = -12 }) {
  const dark = shade(skin, -38)
  return (
    <g transform={`translate(${x} ${y}) rotate(${tilt})`}>
      <path d="M-26 300 L-22 70 L22 70 L26 300 Z" fill={sleeve} />
      <rect x="-24" y="36" width="48" height="60" rx="20" fill={skin} />
      <rect x="-24" y="-46" width="20" height="92" rx="10" fill={skin} transform="rotate(-10 -14 40)" />
      <rect x="2" y="-50" width="20" height="96" rx="10" fill={skin} transform="rotate(10 12 40)" />
      <path d="M-20 60 Q0 50 22 62" stroke={dark} strokeWidth="4" fill="none" strokeLinecap="round" />
    </g>
  )
}

const BACK_ROW = [
  { x: 300, y: 214, scale: 0.92, skin: '#c68642', hair: 'cap', hairColor: '#2a1a12', shirt: '#ffb238', accent: '#ff6b3d', tilt: -6 },
  { x: 600, y: 196, scale: 0.92, skin: '#7a4a2a', hair: 'afro', hairColor: '#1d1410', shirt: '#2fbf9b', tilt: 3 },
  { x: 905, y: 214, scale: 0.92, skin: '#e0ac69', hair: 'buns', hairColor: '#3b2418', shirt: '#6d4aff', tilt: 6 },
]

const FRONT_ROW = [
  { x: 150, y: 300, scale: 1.12, skin: '#a56b46', hair: 'short', hairColor: '#1b1310', shirt: '#2f6fe4', glasses: '#14121c', tilt: -8 },
  { x: 448, y: 318, scale: 1.2, skin: '#8d5524', hair: 'long', hairColor: '#24160f', shirt: '#ffffff', glasses: '#ff2e7e', tilt: -2 },
  { x: 760, y: 312, scale: 1.18, skin: '#5c3a21', hair: 'curly', hairColor: '#120c0a', shirt: '#ffd23f', glasses: '#14121c', tilt: 4 },
  { x: 1052, y: 300, scale: 1.1, skin: '#f1c27d', hair: 'curly', hairColor: '#6b3a1e', shirt: '#ff2e7e', tilt: 9 },
]

export default function StudentCrowd({ className = '' }) {
  return (
    <svg viewBox="0 0 1200 560" className={className} role="img" aria-label="A group of smiling South African students taking a selfie together">
      <defs>
        <radialGradient id="crowd-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ff2e7e" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#ff2e7e" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="600" cy="560" rx="560" ry="380" fill="url(#crowd-glow)" />
      <PeaceHand x={60} y={150} skin="#a56b46" sleeve="#2f6fe4" tilt={-14} />
      {BACK_ROW.map(character => <Character key={character.x} {...character} />)}
      <PeaceHand x={1150} y={150} skin="#f1c27d" sleeve="#ff2e7e" tilt={14} />
      {FRONT_ROW.map(character => <Character key={character.x} {...character} />)}
    </svg>
  )
}
