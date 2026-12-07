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
  /** Kicker label on the project slide. */
  status: string
  /** The slide's shorter line; oneLiner stays for the inspect sheet and the flat page. */
  short: string
}
export type ExperienceItem = { role: string; org: string; dates: string; summary: string; kind: 'work' | 'lead' }
export type Honour = { title: string; issuer: string; year: string; note: string; card?: 'big' | 'small'; label?: string }
export type BeyondCategory = { heading: string; items: string[] }
export type Content = {
  name: 'Roj'
  fullName: 'Genroj Louise Laguna'
  headline: string
  about: string
  howIBuild: string
  origin: { words: string[]; line: string; tech: string[] }
  skills: { group: string; items: string[] }[]
  projects: Project[]
  experience: ExperienceItem[]
  honours: Honour[]
  beyond: Record<'volunteering' | 'music' | 'games' | 'sports' | 'stories', BeyondCategory>
  story: { name: string; log: string }[]
  relics: [string, string, string, string]
  contact: { blurb: string; cta: string; email: string; github: string; linkedin: string; resume: string; phone: string; facebook: string; discord: string }
}

const honour = (title: string, issuer: string, year = '', note = '', card?: Honour['card'], label?: string): Honour => ({ title, issuer, year, note, card, label })

export const CERTS = 'Trainings & certifications'

/** Hall counts, computed from content rather than hard-coded. */
export function honourStats(h: Honour[]): { champs: number; awards: number; certs: number } {
  return {
    champs: h.filter((x) => x.title.startsWith('Champion')).length,
    awards: h.filter((x) => x.title !== CERTS).length,
    certs: h.find((x) => x.title === CERTS)?.note.split('; ').length ?? 0,
  }
}

// Copy from Roj's CV. Anything containing TBD blocks `npm run build`.
export const content: Content = {
  name: 'Roj',
  fullName: 'Genroj Louise Laguna',
  headline: 'I build web apps, games and tools, and I get them shipped.',
  about:
    "I'm Roj, a developer who usually ends up as the main programmer on my team. I handle the functionality and the technical side, lead the project, and keep it moving until it's done. Outside of code I play Dota 2 and Roblox with friends, and I enjoy Souls-like and story RPGs.",
  howIBuild:
    'I build with AI assistance, and I know my programming fundamentals. I can explain every line that ships, and I check what the AI writes before it goes in.',
  origin: {
    words: ['web apps.', 'games.', 'tools.', 'backends.'],
    line: 'Developer. Leader. Problem-Solver.',
    tech: ['React', 'TypeScript', 'Node.js', 'Flutter', 'Firebase Firestore', 'Unity'],
  },
  skills: [
    {
      group: 'Software Development',
      items: ['Backend Development', 'API Integration', 'Cross-Platform Development', 'Responsive Web Development', 'Application & Game Development'],
    },
    {
      group: 'Tech',
      items: ['React', 'TypeScript', 'JavaScript', 'HTML', 'CSS', 'Node.js', 'Flutter', 'Capacitor', 'Progressive Web App', 'Firebase Firestore', 'MariaDB', 'Unity', 'C#', 'ESP32', 'LoRa'],
    },
    {
      group: 'Systems Analysis & Design',
      items: ['Requirements Analysis', 'Process & Workflow Analysis', 'Technical Documentation', 'System Design', 'Problem Analysis'],
    },
    {
      group: 'Project Management',
      items: ['Project & Event Planning', 'Task Delegation', 'Team Coordination', 'Resource Management', 'Risk Assessment', 'Stakeholder Engagement'],
    },
    {
      group: 'Professional',
      items: ['Leadership', 'Communication', 'Critical Thinking', 'Problem-Solving', 'Teamwork', 'Adaptability', 'Time Management', 'Decision-Making'],
    },
  ],
  projects: [
    {
      id: 'vella',
      teamSize: 4,
      timeline: '2025 – Present',
      name: 'VELLA: Virtual Enhanced Lifeline for Lifeblood Accessibility',
      oneLiner:
        'A digital blood donation platform that streamlines donor coordination and improves blood accessibility for healthcare institutions and communities.',
      role: 'Lead Programmer & Backend Developer',
      stack: ['Flutter', 'React', 'Node.js', 'Firebase Firestore'],
      owned: 'Lead programming and the backend.',
      outcome: 'Beta, live',
      links: { demo: 'https://vella-savinglives.com' },
      images: ['/projects/vella.jpg'],
      status: 'Beta, live',
      short: 'A blood donation platform that connects donors with hospitals and communities.',
    },
    {
      id: 'myth-mayhem',
      teamSize: 8,
      timeline: '2026 – Present',
      name: 'Myth Mayhem: Philippine Mythology Card Battler',
      oneLiner: 'A cross-platform 1v1 strategic card game inspired by Philippine mythology.',
      role: 'Lead Game Developer',
      stack: ['Unity', 'C#'],
      owned: 'Turn-based combat, card mechanics, AI opponents, deck building and multiplayer.',
      outcome: 'Game development competition entry',
      links: { demo: 'https://mythmayhem.vercel.app' },
      images: ['/projects/myth-mayhem.jpg'],
      status: 'Competition entry',
      short: 'A 1v1 card battler built on Philippine mythology.',
    },
    {
      id: 'kalinga',
      teamSize: 4,
      timeline: '2026',
      name: 'KALINGA: Privacy-Matched STI Testing Navigation and Appointment System',
      oneLiner:
        'A mobile-first web app connecting young people with verified STI information, privacy-matched healthcare facilities and confidential appointment requests.',
      role: 'Co-Developer',
      stack: ['Progressive Web App'],
      owned: 'Co-developed the mobile-first Progressive Web App.',
      outcome: 'Hackathon entry',
      links: { demo: 'https://kalinga-pwa.vercel.app' },
      images: ['/projects/kalinga.jpg'],
      status: 'Hackathon entry',
      short: 'Private, judgment-free help finding STI testing near you.',
    },
    {
      id: 'agap',
      teamSize: 3,
      timeline: '2026 – Present',
      name: 'AGAP: Automated Grid for Alert Preparedness',
      oneLiner: 'An offline-first disaster communication system for connectivity-independent emergency response.',
      role: 'CTO & Programmer',
      stack: ['React', 'TypeScript', 'Capacitor', 'Node.js', 'MariaDB', 'ESP32', 'LoRa'],
      owned: 'Application architecture, local data management, emergency messaging, and the LoRa mesh: ESP32 field nodes relaying to a Raspberry Pi hub (planned hardware phase).',
      outcome: 'Disaster resilience innovation competition entry, in development',
      links: {},
      images: ['/projects/agap.png'],
      status: 'In development',
      short: 'Disaster alerts that still work when the internet is down.',
    },
    {
      id: 'joprol',
      name: 'JOPROL Tapsilogan Website',
      oneLiner: 'A commissioned static business website, built and deployed on my own.',
      role: 'Full-Stack Developer',
      teamSize: 1,
      timeline: '2026',
      stack: ['HTML', 'CSS', 'JavaScript'],
      owned: 'Requirements gathering, responsive web development, content organization and hosting configuration.',
      outcome: 'Commissioned, live',
      links: { demo: 'https://joprol-tapsilogan.vercel.app' },
      images: ['/projects/joprol.jpg'],
      status: 'Commissioned, live',
      short: 'A website for a local silog restaurant, built and deployed solo.',
    },
  ],
  experience: [
    {
      kind: 'work',
      role: 'Freelance Generalist',
      org: 'Self Employed',
      dates: '2024 – Present',
      summary:
        'Website development, document preparation, event production assistance, voice-over recording and digital media support for individual clients and organizations.',
    },
    {
      kind: 'work',
      role: 'Remote Sales Representative',
      org: 'Remote Enterprise',
      dates: '2023 – 2024',
      summary: 'Managed customer inquiries, presented products, handled online sales communications and coordinated client follow-ups using Notion and Discord.',
    },
    {
      kind: 'work',
      role: 'Student Assistant',
      org: 'Marinduque State University, College of Business and Accountancy',
      dates: '2022 – 2023',
      summary: 'Document processing, records management, data encoding, report preparation, student assistance and inter-office coordination.',
    },
    {
      kind: 'work',
      role: 'Logistics Assistant',
      org: 'Enterprise Operations',
      dates: '2022 – 2023',
      summary: 'Coordinated material deliveries with truck drivers and clients, monitored logistics, and assisted with delivery scheduling and order fulfillment.',
    },
    {
      kind: 'lead',
      role: 'Technical Leadership',
      org: 'Software Development Projects',
      dates: '2023 – Present',
      summary:
        'Lead Programmer, Backend Developer and Technical Lead across multiple software projects: system architecture, technical decisions, task delegation and implementation.',
    },
    {
      kind: 'lead',
      role: 'Auxiliary Chancellor',
      org: 'Alpha Phi Omega, Pi Gamma Chapter (Marinduque State University)',
      dates: '2026 – Present',
      summary: 'Supports chapter leadership and operations, including member coordination, activity planning and chapter initiatives.',
    },
    {
      kind: 'lead',
      role: 'Commissioner',
      org: 'Marinduque State University, Commission on Student Elections',
      dates: 'September 2026',
      summary:
        "Worked with the university's ICT Unit on election system functionality, testing and technical issues, and helped plan university-wide student elections.",
    },
    {
      kind: 'lead',
      role: 'President',
      org: 'Marinduque State University Student Volunteers',
      dates: '2023 – 2026',
      summary: 'Led operations, coordinated volunteer activities, managed members and committees, and organized initiatives with university stakeholders.',
    },
    {
      kind: 'lead',
      role: 'Section Chair for Collegiate Fraternity',
      org: 'Alpha Phi Omega Philippines Inc., Section 1, Marinduque',
      dates: '2022 – 2024',
      summary: 'Coordinated collegiate chapter activities and initiatives with chapters and alumni associations across the section.',
    },
    {
      kind: 'lead',
      role: 'Council Scout Representative',
      org: 'Boy Scouts of the Philippines, Marinduque Council',
      dates: '2019 – 2020',
      summary:
        'Represented fellow scouts at council level, led donation initiatives, and took part in regional and national scouting events and youth forums.',
    },
  ],
  honours: [
    honour('Top 12 Finalist, Philippine Startup Week', 'National Flash Pitching for SIW 2027 Indonesia', '', 'Out of 75+ startups, for the SIW 2027 Indonesia flash pitch.', 'small', 'Finalist'),
    honour('Startup Exhibitor, Team VELLA', 'Philippine Startup Week, Quezon City', '2026', 'Showed VELLA at Philippine Startup Week in Quezon City.', 'small', 'Exhibitor · 2026'),
    honour('Champion, HANDA MIMAROPA Resilience Innovation Challenge', 'DOST, RSTW 2026', '2026', 'First place at DOST Regional Science and Technology Week 2026.', 'big', 'Champion · 2026'),
    honour('Champion, Provincial Pitching Competition', 'DOST', '', 'Won the DOST provincial pitching round.', 'big', 'Champion'),
    honour('Champion, Hackathon', 'Marinduque Innovation Fest', '2026', 'Top team at the Marinduque Innovation Fest 2026 hackathon.', 'big', 'Champion · 2026'),
    honour('Champion, Level Up 3.0 E-Sports Game Development Challenge', 'Regional Qualifiers', '', 'Won the regional qualifiers, then exhibited at the national finals.', 'big', 'Champion'),
    honour('2nd Runner-Up, Base Hackathon', 'Game Development', '', 'Third place in the game development track.', 'small', '2nd Runner-up'),
    honour('National Exhibitor, Level Up 3.0 E-Sports Game Development Challenge', 'National finals'),
    honour('2nd Runner-Up, eGames Sport Development Challenge', 'Marinduque Innovation Fest', '2026'),
    honour('Student Speaker, MarSU SDG Fridays 2026', 'Team VELLA, with HCMUT Vietnam', '2026', 'Innovating Beyond Borders: global partnerships for industry, innovation and infrastructure.'),
    honour("Dean's Lister", 'Marinduque State University', '', 'Academic honour at Marinduque State University.', 'small', 'Academic'),
    honour('Outstanding Student Volunteer', 'Marinduque State College', '2022'),
    honour('Top 3, National Board of Review for Eagle Scouts', 'BSP, Marinduque Council', '2019'),
    honour('Eagle Scout Awardee', 'Boy Scouts of the Philippines'),
    honour(
      'Trainings & certifications',
      '14 programmes',
      '2023 – 2026',
      "Google IT Support Professional Certificate (Coursera); Introduction to Cybersecurity (Cisco); Operating Systems Basics (Cisco); Introduction to Java (SoloLearn); Java Intermediate (SoloLearn); Team1 Philippines University Connect (Avalanche); Base Hackathon (Base Philippines); Blockchain and AI for Web3 (Cryptita Plays); Blockchain Innovation Seminar (Cryptita Plays); Online Global Cultural Exchange (ASEAN); ASEAN Digital Literacy Programme (DICT); PNPKI data security (DICT); OGPinas National Advocacy Campaign (DBM); 1st MSC Student Leader's Summit",
    ),
  ],
  beyond: {
    volunteering: {
      heading: 'Volunteering',
      items: [
        'President of Marinduque State University Student Volunteers, 2023 to 2026.',
        'Outstanding Student Volunteer 2022, Marinduque State College.',
        'Eagle Scout, and Council Scout Representative for the Marinduque Council.',
        'Alpha Phi Omega: Section Chair, now Auxiliary Chancellor of the Pi Gamma Chapter.',
      ],
    },
    music: { heading: 'Music', items: ['Punk rock, alternative rock, nu metal and soft rock.', 'https://open.spotify.com/user/31nnrymbxijy726lbnvr7zfyht2a'] },
    games: { heading: 'Games', items: ['Dota 2 and Roblox with friends.', 'Souls-likes and story RPGs.'] },
    sports: { heading: 'Sports', items: ['Basketball and pickleball.'] },
    stories: { heading: 'Stories', items: ['Game of Thrones and other medieval epics, anti-war films and historical movies.', 'Anime: One Piece, Black Clover, Naruto, Bleach.'] },
  },
  story: [
    { name: 'The Core', log: 'Click the mark or scroll to begin · keys 1–5 jump.' },
    { name: 'The Spark', log: 'Who I am and what I build.' },
    { name: 'The Forge', log: 'Five builds, idea to shipped.' },
    { name: 'The Guild', log: 'Work and leadership, year by year.' },
    { name: 'The Hall', log: 'Championships, awards, certifications.' },
    { name: 'The Signal', log: 'Reach me any way you like.' },
  ],
  relics: ['Grit', 'Craft', 'Trust', 'Resolve'],
  contact: {
    blurb: "Currently open to software development and project management internship opportunities.",
    cta: "Let's connect.",
    email: 'roj.laguna@gmail.com',
    github: 'https://github.com/Roj-xx',
    linkedin: 'https://www.linkedin.com/in/rojlaguna/',
    resume: '', // no public PDF yet; empty hides every Resume link
    phone: '+639955436453',
    facebook: 'https://www.facebook.com/roojjj.xx',
    discord: 'https://discord.com/users/889526388477005924',
  },
}
