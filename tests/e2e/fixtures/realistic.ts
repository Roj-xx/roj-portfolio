import type { Page } from '@playwright/test'

// Realistic-size content for layout tests: 6 projects (2-line one-liners, one very long name), 20 skills, 6 roles.
// Served in place of /src/content.ts by Playwright on the dev server only, so it never reaches src/ or a build.
const skills = [
  { group: 'Languages', items: ['TypeScript', 'JavaScript', 'Python', 'C#', 'Java', 'SQL', 'Lua'] },
  { group: 'Web', items: ['React', 'Next.js', 'Node.js', 'Express', 'Tailwind CSS', 'three.js'] },
  { group: 'Data and tools', items: ['PostgreSQL', 'Firebase', 'Git', 'Docker', 'Figma', 'Unity', 'Roblox Studio'] },
]
const project = (n: number, name: string, stack: string[]) => ({
  id: `project-${n}`,
  name,
  oneLiner: 'A tool that helps a small team track requests, approvals and stock levels without the spreadsheet chaos.',
  role: n % 2 ? 'Lead programmer and project lead' : 'Full-stack developer',
  teamSize: 4,
  stack,
  timeline: 'Aug 2024 to Dec 2024 (16 weeks)',
  owned: 'The data model, the API and most of the front end; I also ran the weekly planning.',
  outcome: 'Shipped to the client on time; used daily by 30 staff.',
  links: { repo: 'https://github.com/example/repo' },
  images: [],
  status: 'Shipped',
  short: 'Tracks requests, approvals and stock for a small team.',
})

export const realistic = {
  skills,
  projects: [
    project(1, 'Campus Inventory and Procurement Management System', ['TypeScript', 'React', 'Node.js', 'PostgreSQL']),
    project(2, 'Kubo', ['React', 'Firebase', 'Tailwind CSS']),
    project(3, 'SupercalifragilisticDashboardGenerator', ['Python', 'SQL', 'Docker']),
    project(4, 'Forge of Embers', ['Unity', 'C#', 'Figma']),
    project(5, 'Obby Rush', ['Roblox Studio', 'Lua']),
    project(6, 'Portfolio Flythrough', ['TypeScript', 'React', 'three.js', 'Git']),
  ],
  experience: Array.from({ length: 6 }, (_, i) => ({
    role: ['Software Development Intern', 'Lead Programmer', 'Project Manager', 'Freelance Web Developer', 'Teaching Assistant', 'Game Jam Developer'][i],
    org: ['Northwind Solutions Inc.', 'Capstone Team Kalibrasyon', 'University Dev Guild', 'Self-employed', 'College of Computing', 'Global Game Jam Manila'][i],
    dates: `${2019 + i} to ${2020 + i}`,
    summary: 'Built and shipped features end to end, from the database schema to the UI, and kept the team on schedule with short weekly plans and code reviews.',
    kind: i < 3 ? 'work' : 'lead',
  })),
}

/** Serve the realistic fixture as the content module (Vite dev server: /src/content.ts, any query). */
export async function useRealisticContent(page: Page) {
  await page.route((u) => u.pathname === '/src/content.ts', async (route) => {
    const headers = { ...route.request().headers() }
    delete headers['if-none-match'] // a 304 would have no body to append to
    const res = await route.fetch({ headers })
    const body = (await res.text()) + `\nObject.assign(content, ${JSON.stringify(realistic)});\n`
    await route.fulfill({ response: res, body, headers: { ...res.headers(), 'content-type': 'application/javascript' } })
  })
}
