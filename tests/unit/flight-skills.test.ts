import { expect, it } from 'vitest'
import type { Project } from '../../src/content'
import { projectsUsing } from '../../src/flight/skills'

it('matches stack case-insensitively', () =>
  expect(projectsUsing('react', [{ stack: ['React'] }, { stack: ['Unity'] }] as Project[])).toEqual([0]))
