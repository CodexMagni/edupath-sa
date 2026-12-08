// Sample content for the public landing + discovery experience.
// Replace with live data (Supabase) when the corresponding tables exist.
// NOTE: success stories below are placeholders — swap for real, consented quotes before launch.

export const CATEGORIES = [
  { id: 'all', label: 'All' },
  { id: 'matric', label: 'Matric prep' },
  { id: 'stem', label: 'STEM' },
  { id: 'funding', label: 'Funding' },
  { id: 'careers', label: 'Careers' },
  { id: 'tvet', label: 'TVET' },
  { id: 'wellbeing', label: 'Wellbeing' },
]

export const COURSES = [
  { id: 'c1', title: 'Calculus crash course', tag: 'Matric Maths', category: 'matric', minutes: 45, learners: 1240, tone: 'navy', icon: 'Sigma', level: 'Grade 12' },
  { id: 'c2', title: 'Write a winning bursary letter', tag: 'Funding', category: 'funding', minutes: 30, learners: 2310, tone: 'red', icon: 'PenLine', level: 'All grades' },
  { id: 'c3', title: 'University or TVET?', tag: 'Pathways', category: 'tvet', minutes: 20, learners: 980, tone: 'teal', icon: 'Compass', level: 'Grade 10–12' },
  { id: 'c4', title: 'Beat the NBT', tag: 'Test prep', category: 'matric', minutes: 60, learners: 1675, tone: 'blue', icon: 'Target', level: 'Grade 12' },
  { id: 'c5', title: 'Coding foundations: Python', tag: 'STEM', category: 'stem', minutes: 90, learners: 3120, tone: 'navy', icon: 'Code2', level: 'Beginner' },
  { id: 'c6', title: 'Your first CV', tag: 'Careers', category: 'careers', minutes: 25, learners: 1430, tone: 'cream', icon: 'FileText', level: 'All grades' },
  { id: 'c7', title: 'Managing exam stress', tag: 'Wellbeing', category: 'wellbeing', minutes: 15, learners: 2045, tone: 'teal', icon: 'HeartPulse', level: 'All grades' },
  { id: 'c8', title: 'Physical Sciences: Mechanics', tag: 'STEM', category: 'stem', minutes: 50, learners: 1110, tone: 'red', icon: 'Atom', level: 'Grade 11–12' },
]

export const COMMUNITIES = [
  { id: 'm1', name: 'Matric Class of 2027', blurb: 'Study groups, past papers and late-night motivation.', members: 8420, category: 'matric', tone: 'red', icon: 'GraduationCap', active: true },
  { id: 'm2', name: 'Future Engineers SA', blurb: 'Maths, physics and what engineering is really like.', members: 3910, category: 'stem', tone: 'navy', icon: 'Cog', active: true },
  { id: 'm3', name: 'Health Sciences Hopefuls', blurb: 'Medicine, nursing, pharmacy and allied health routes.', members: 2780, category: 'stem', tone: 'teal', icon: 'Stethoscope' },
  { id: 'm4', name: 'TVET & Trades', blurb: 'Apprenticeships, N-courses and skilled careers.', members: 1960, category: 'tvet', tone: 'blue', icon: 'Wrench' },
  { id: 'm5', name: 'First-Gen Students', blurb: 'First in your family to study? You are not alone.', members: 4350, category: 'careers', tone: 'cream', icon: 'Users' },
  { id: 'm6', name: 'Creatives & Design', blurb: 'Portfolios, art schools and creative careers.', members: 1620, category: 'careers', tone: 'red', icon: 'Palette' },
]

export const EVENTS = [
  { id: 'e1', title: 'NSFAS application walk-through', day: '14', month: 'Jan', time: '18:00', mode: 'Online', category: 'funding', spots: 120 },
  { id: 'e2', title: 'Careers in tech: student panel', day: '22', month: 'Jan', time: '17:30', mode: 'Online', category: 'careers', spots: 80 },
  { id: 'e3', title: 'Open day prep: questions to ask', day: '03', month: 'Feb', time: '10:00', mode: 'Johannesburg', category: 'matric', spots: 45 },
  { id: 'e4', title: 'Study-smart bootcamp', day: '15', month: 'Feb', time: '09:00', mode: 'Cape Town', category: 'wellbeing', spots: 60 },
]

export const OPPORTUNITIES = [
  { id: 'o1', title: 'STEM bursaries closing soon', meta: '12 listings', tone: 'red', icon: 'Wallet2', category: 'funding' },
  { id: 'o2', title: 'Holiday job-shadow programmes', meta: '6 listings', tone: 'navy', icon: 'Briefcase', category: 'careers' },
  { id: 'o3', title: 'TVET learnerships', meta: '9 listings', tone: 'teal', icon: 'Hammer', category: 'tvet' },
]

export const STORIES = [
  { id: 's1', name: 'Lerato M.', role: 'Now studying BSc Computer Science', quote: 'I didn’t know my APS was enough for CS until I mapped my subjects here. Seeing the options in one place changed everything.', tone: 'navy' },
  { id: 's2', name: 'Sipho N.', role: 'Electrical engineering apprentice', quote: 'Everyone pushed university, but the TVET route fit me better. The community helped me find a learnership.', tone: 'teal' },
  { id: 's3', name: 'Ayesha K.', role: 'First-year nursing student', quote: 'The cost planner showed me exactly what my bursary covered and what I still needed. No surprises in first year.', tone: 'red' },
]
