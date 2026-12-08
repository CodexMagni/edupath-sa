// Landing page photo gallery and featured learners.
//
// ── Adding your own photos ──────────────────────────────────────────────────
// 1. Put the files in  public/images/gallery/  (for example person-01.jpg).
// 2. List them below with a short description for screen readers:
//      { src: '/images/gallery/person-01.jpg', alt: 'Learner smiling outside a lecture hall' },
// 3. Save. The three moving rows use every photo listed here, in order,
//    spread across the rows. Square or portrait photos of about 800px work best.
// Until at least one photo is listed, abstract placeholder tiles fill the rows.
export const GALLERY_PHOTOS = [
  // { src: '/images/gallery/person-01.jpg', alt: '' },
]

// Muted tones for the placeholder tiles (no faces, no stock photos).
export const PLACEHOLDER_TONES = [
  ['#1c2a22', '#3f5a45'], ['#1a1f2b', '#38465f'], ['#2a2119', '#5b4632'], ['#1f1a26', '#463a57'],
  ['#18241f', '#2f5546'], ['#261b1b', '#5a3434'], ['#1b2226', '#3b5560'], ['#232318', '#525236'],
  ['#1e1a22', '#4b3f52'], ['#17201a', '#355239'], ['#251e17', '#6a4e30'], ['#191c24', '#3c4a6a'],
  ['#221a1e', '#5a3a48'], ['#1a2422', '#3a5e57'], ['#24201a', '#5c5038'],
]

// Illustrative learner profiles for the featured carousel. Replace them with real,
// consented learner stories when you have them.
export const FEATURED_LEARNERS = [
  {
    id: 'lerato', name: 'Lerato M.', handle: '@lerato.codes', initials: 'LM', tone: ['#3f5a45', '#a8d5a2'],
    bio: 'Mapped her subjects, found her APS was enough for Computer Science, and never looked back.',
    stats: [['36', 'APS'], ['14', 'Matches'], ['3', 'Groups']],
  },
  {
    id: 'sipho', name: 'Sipho N.', handle: '@sipho.builds', initials: 'SN', tone: ['#38465f', '#9dbdf1'],
    bio: 'Chose the TVET route for electrical engineering and landed a learnership through the community.',
    stats: [['28', 'APS'], ['9', 'Matches'], ['2', 'Groups']],
  },
  {
    id: 'ayesha', name: 'Ayesha K.', handle: '@ayesha.rn', initials: 'AK', tone: ['#5a3434', '#f0bb88'],
    bio: 'Used the cost planner to see what her bursary covered before her first year of nursing.',
    stats: [['33', 'APS'], ['11', 'Matches'], ['4', 'Groups']],
  },
  {
    id: 'thabo', name: 'Thabo D.', handle: '@thabo.law', initials: 'TD', tone: ['#463a57', '#c0b0f2'],
    bio: 'Compared law programmes across three provinces and tracked every closing date in one place.',
    stats: [['38', 'APS'], ['7', 'Matches'], ['2', 'Groups']],
  },
  {
    id: 'naledi', name: 'Naledi P.', handle: '@naledi.designs', initials: 'NP', tone: ['#6a4e30', '#ecc77f'],
    bio: 'Turned a love of drawing into a design diploma plan, with funding options lined up early.',
    stats: [['31', 'APS'], ['12', 'Matches'], ['5', 'Groups']],
  },
]
