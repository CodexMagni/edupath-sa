/** @type {import('tailwindcss').Config} */

// EduPath SA "Gallery" theme: a dark, cinematic look (deep black page, charcoal
// surfaces, soft white type, italic serif accents, a quiet sage glow).
//
// The app was written for a light theme, so the palette is inverted here rather
// than in every component: `white` is the card surface, `ink` is the main text
// colour, the stone scale runs dark (50) to light (950), and the pastel status
// tints (amber-50, emerald-100 …) are dark tints with light text shades.
// Use `snow` for text that must stay white on photos or the dark `night` colour.

const tint = (dark, mid, light) => ({
  50: dark[0], 100: dark[1], 200: dark[2], 300: dark[3],
  400: mid[0], 500: mid[1], 600: light[0], 700: light[1], 800: light[2], 900: light[3], 950: light[3],
})

export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        page:        '#050505',
        ink:         '#f2f2f0',
        'page-dark': '#050505',
        'ink-dark':  '#f2f2f0',
        night:       '#0b0b0c',
        snow:        '#ffffff',
        // Card surface. Many components use bg-white for cards.
        white:       '#0f0f10',
        black:       '#000000',

        // Neutrals, dark to light
        stone: {
          50:  '#0a0a0b',
          100: '#111112',
          150: '#151516',
          200: '#1d1d1f',
          300: '#2a2a2d',
          400: '#6b6b71',
          500: '#8d8d93',
          600: '#a9a9ae',
          700: '#c6c6ca',
          800: '#dcdcdf',
          900: '#ececee',
          950: '#f5f5f6',
        },
        slate: {
          50: '#0a0a0b', 100: '#111112', 200: '#1d1d1f', 300: '#2a2a2d', 400: '#6b6b71',
          500: '#8d8d93', 600: '#a9a9ae', 700: '#c6c6ca', 800: '#dcdcdf', 900: '#ececee',
        },

        // Quiet sage for interaction and highlights
        accent: {
          DEFAULT: '#a8d5a2',
          hover:   '#c4e6bf',
          muted:   '#b9b3a6',
        },

        // Marketing palette, mapped onto the gallery theme
        brand: {
          navy:   '#f2f2f0',
          red:    '#a8d5a2',
          blue:   '#c9c6d6',
          teal:   '#d6e5d0',
          cream:  '#17171a',
          orange: '#e2c9a6',
          pink:   '#e6c3cf',
        },
        mist: '#0b0b0c',

        success: '#8fd19e',
        warning: '#e8c27a',
        danger:  '#f08a98',
        info:    '#b4a7f5',

        // Status tints: dark backgrounds (50–300), readable light text (600–900)
        amber:   tint(['#1f1a0e', '#2a2210', '#4a3a16', '#6b521c'], ['#d4a64a', '#e0b259'], ['#ecc77f', '#f2d495', '#f6e0b0', '#faecd0']),
        yellow:  tint(['#1f1c0c', '#2a250f', '#4a4116', '#6b5d1c'], ['#d9c04a', '#e3ca57'], ['#ecd67c', '#f2df95', '#f6e8b0', '#faf1d0']),
        emerald: tint(['#0d1d15', '#10281c', '#17402c', '#1f5a3d'], ['#5fbf8a', '#6fcb97'], ['#8fd8ad', '#a6e1bd', '#bfead0', '#d8f3e2']),
        green:   tint(['#0e1c12', '#112617', '#1a3e24', '#245733'], ['#6cc27f', '#7ccc8d'], ['#98d8a6', '#ade1b8', '#c3eacb', '#dbf3df']),
        red:     tint(['#221012', '#2e1316', '#4e1c22', '#70262e'], ['#e3707d', '#ea7f8b'], ['#f09aa4', '#f4adb5', '#f7c2c8', '#fbdade']),
        rose:    tint(['#221015', '#2e131a', '#4e1c29', '#702639'], ['#e46f8f', '#eb7f9c'], ['#f09ab2', '#f4adc0', '#f7c2d0', '#fbdae3']),
        blue:    tint(['#0e1524', '#111b30', '#192a4c', '#223a6b'], ['#6f9be6', '#7fa8ec'], ['#9dbdf1', '#b2cbf4', '#c6d9f7', '#dde8fb']),
        sky:     tint(['#0c1a22', '#0f222d', '#163649', '#1f4b66'], ['#5fb3e0', '#70bee6'], ['#93cfee', '#aad9f2', '#c2e4f6', '#dbeffa']),
        indigo:  tint(['#131326', '#181833', '#252552', '#333373'], ['#8a8ae8', '#9898ed'], ['#b0b0f2', '#c0c0f5', '#d0d0f8', '#e2e2fb']),
        violet:  tint(['#171226', '#1e1733', '#2f2352', '#413073'], ['#a08ae8', '#ac98ed'], ['#c0b0f2', '#ccc0f5', '#dad0f8', '#e8e2fb']),
        purple:  tint(['#1a1226', '#221733', '#362352', '#4b3073'], ['#b08ae8', '#ba98ed'], ['#ccb0f2', '#d6c0f5', '#e2d0f8', '#eee2fb']),
        pink:    tint(['#221020', '#2e132b', '#4e1c48', '#702667'], ['#e46fc8', '#eb7fd1'], ['#f09ade', '#f4ade5', '#f7c2ec', '#fbdaf4']),
        orange:  tint(['#22160c', '#2e1d0f', '#4e3016', '#70441e'], ['#e39a55', '#eaa765'], ['#f0bb88', '#f4c99f', '#f7d7b8', '#fbe8d6']),
        teal:    tint(['#0c1d1c', '#0f2726', '#163f3d', '#1f5a57'], ['#56c2b8', '#66cbc2'], ['#8cd9d1', '#a3e1db', '#bdeae5', '#d8f4f1']),
      },
      backgroundImage: {
        // Light sage sheen; dark text (text-white maps to the surface colour) reads on it
        sunset: 'linear-gradient(135deg, #e7f3e1 0%, #c9e4c2 55%, #a8d5a2 100%)',
        'sunset-deep': 'linear-gradient(135deg, #f2f2f0 0%, #c9e4c2 100%)',
        aurora: 'radial-gradient(80% 60% at 50% 0%, rgba(168,213,162,.18) 0%, transparent 60%), radial-gradient(60% 50% at 100% 100%, rgba(255,255,255,.05) 0%, transparent 60%)',
        spotlight: 'radial-gradient(50% 60% at 50% 40%, rgba(168,213,162,.16) 0%, rgba(168,213,162,.05) 40%, transparent 70%)',
      },
      boxShadow: {
        glow: '0 24px 70px -24px rgba(168, 213, 162, 0.45)',
        float: '0 1px 0 rgba(255,255,255,.04) inset, 0 30px 60px -30px rgba(0,0,0,.8)',
      },
      fontFamily: {
        sans:  ['Inter', 'system-ui', 'sans-serif'],
        serif: ['"Instrument Serif"', 'Georgia', 'serif'],
      },
      fontSize: {
        '2xs': ['0.625rem', { lineHeight: '1rem' }],
        xs:    ['0.75rem',  { lineHeight: '1.125rem' }],
        sm:    ['0.875rem', { lineHeight: '1.375rem' }],
        base:  ['1rem',     { lineHeight: '1.6rem' }],
        lg:    ['1.125rem', { lineHeight: '1.75rem' }],
        xl:    ['1.25rem',  { lineHeight: '1.875rem' }],
        '2xl': ['1.5rem',   { lineHeight: '2rem' }],
        '3xl': ['1.875rem', { lineHeight: '2.375rem' }],
        '4xl': ['2.25rem',  { lineHeight: '2.75rem' }],
        '5xl': ['3rem',     { lineHeight: '3.5rem' }],
        '6xl': ['3.75rem',  { lineHeight: '4.25rem' }],
        '7xl': ['4.5rem',   { lineHeight: '5rem' }],
      },
      // The gallery look uses lighter type: heavy weights render as semibold.
      fontWeight: {
        bold: '600',
        extrabold: '600',
        black: '700',
      },
      letterSpacing: {
        tightest: '-0.04em',
        tighter:  '-0.025em',
        tight:    '-0.015em',
        normal:   '0em',
        wide:     '0.04em',
        wider:    '0.08em',
        widest:   '0.16em',
      },
      borderColor: {
        DEFAULT: '#1d1d1f',
      },
      borderWidth: {
        DEFAULT: '1px',
        '0':     '0',
        '2':     '2px',
      },
    },
  },
  plugins: [],
}
