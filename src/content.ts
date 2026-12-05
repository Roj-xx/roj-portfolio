export type Project = {
  id: string
  name: string
  oneLiner: string
  role: string
  teamSize: number
  stack: string[]
  timeline: string
  owned: string
  outcome: string
  links: { repo?: string; demo?: string }
  images: string[]
}
export type ExperienceItem = { role: string; org: string; dates: string; summary: string }
export type Honour = { title: string; issuer: string; year: string; note: string }
export type BeyondCategory = { heading: string; items: string[] }
export type Content = {
  name: 'Roj'
  fullName: 'Genroj Louise Laguna'
  headline: string
  about: string
  howIBuild: string
  skills: { group: string; items: string[] }[]
  projects: Project[]
  experience: ExperienceItem[]
  honours: Honour[]
  beyond: Record<'volunteering' | 'music' | 'games' | 'sports' | 'stories', BeyondCategory>
  story: { name: string; log: string }[]
  relics: [string, string, string, string]
  contact: { blurb: string; email: string; github: string; linkedin: string; resume: string }
}

const placeholderProject = (n: number): Project => ({
  id: `project-${n}`,
  name: `TBD project ${n} name`,
  oneLiner: 'TBD one-line description',
  role: 'TBD role',
  teamSize: 1,
  stack: ['TBD stack'],
  timeline: 'TBD timeline',
  owned: 'TBD what I owned',
  outcome: 'TBD outcome',
  links: {},
  images: [],
})

// Draft copy for Roj to edit. Anything starting with TBD blocks build:prod.
export const content: Content = {
  name: 'Roj',
  fullName: 'Genroj Louise Laguna',
  headline: 'I build web apps, games and tools, and I get them shipped.',
  about:
    "I'm Roj, a developer who usually ends up as the main programmer on my team. I handle the functionality and the technical side, lead the project, and keep it moving until it's done. Outside of code I play Dota 2 and Roblox with friends, and I enjoy Souls-like and story RPGs.",
  howIBuild:
    'I build with AI assistance, and I know my programming fundamentals. I can explain every line that ships, and I check what the AI writes before it goes in.',
  skills: [
    { group: 'TBD group', items: ['TBD skill'] },
  ],
  projects: [1, 2, 3, 4, 5].map(placeholderProject),
  experience: [{ role: 'TBD role', org: 'TBD organisation', dates: 'TBD dates', summary: 'TBD summary' }],
  honours: [1, 2, 3].map((n) => ({ title: `TBD honour ${n} title`, issuer: 'TBD issuer', year: 'TBD year', note: 'TBD note' })),
  // Category names are structure; every item is a placeholder until Roj supplies details.
  beyond: {
    volunteering: { heading: 'Volunteering', items: ['TBD volunteering story'] },
    music: { heading: 'Music', items: ['TBD music'] },
    games: { heading: 'Games', items: ['TBD games'] },
    sports: { heading: 'Sports', items: ['TBD sports'] },
    stories: { heading: 'Stories', items: ['TBD movies, genres and medieval favourites'] },
  },
  story: [
    { name: 'The Core', log: 'Something is waiting at the centre.' },
    { name: 'The Spark', log: 'Every build starts as a rough stone.' },
    { name: 'The Forge', log: 'Each one was struck until it held.' },
    { name: 'The Guild', log: 'No one forges alone.' },
    { name: 'The Hall', log: 'Some of it was noticed.' },
    { name: 'The Signal', log: 'It holds. Send word.' },
  ],
  relics: ['Grit', 'Craft', 'Trust', 'Resolve'],
  contact: {
    blurb: 'Looking for a software development or project management internship.',
    email: 'TBD email',
    github: 'TBD github url',
    linkedin: 'TBD linkedin url',
    resume: '/resume.pdf',
  },
}
