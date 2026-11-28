import { existsSync } from 'node:fs'
import { content } from '../src/content.ts'
import { findMissingFiles, findPlaceholders, findUnknownStack } from '../src/content.check.ts'

const placeholders = findPlaceholders(content)
const unknown = findUnknownStack(content)
const missing = findMissingFiles(content, (p) => existsSync('public' + p))

if (placeholders.length || unknown.length || missing.length) {
  if (placeholders.length) console.error('Placeholder content (TBD):\n  ' + placeholders.join('\n  '))
  if (unknown.length) console.error('Stack entries not listed in skills:\n  ' + unknown.join('\n  '))
  if (missing.length) console.error('Missing files in public/:\n  ' + missing.join('\n  '))
  process.exit(1)
}
console.log('Content check passed.')
