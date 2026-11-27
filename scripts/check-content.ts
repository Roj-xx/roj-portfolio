import { existsSync } from 'node:fs'
import { content } from '../src/content.ts'
import { findMissingFiles, findPlaceholders } from '../src/content.check.ts'

const placeholders = findPlaceholders(content)
const missing = findMissingFiles(content, (p) => existsSync('public' + p))

if (placeholders.length || missing.length) {
  if (placeholders.length) console.error('Placeholder content (TBD):\n  ' + placeholders.join('\n  '))
  if (missing.length) console.error('Missing files in public/:\n  ' + missing.join('\n  '))
  process.exit(1)
}
console.log('Content check passed.')
