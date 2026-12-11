import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

/* The kit's shared stylesheet as a browser resolves it. src/styles/ui-kit.css is the entry the
 * package exports; it holds only its header and one `@import './part.css';` line per part, in
 * cascade order. A test that reads CSS as text reads it through here, so it sees every rule in the
 * order the cascade does, whichever part file the rule lives in. */

export const STYLES = resolve(dirname(fileURLToPath(import.meta.url)), '../styles')
export const ENTRY = resolve(STYLES, 'ui-kit.css')

const IMPORT = /^@import '\.\/([\w-]+\.css)';$/

/** The part files the entry imports, in the order it imports them. */
export function kitParts(): string[] {
  return readFileSync(ENTRY, 'utf8')
    .split('\n')
    .flatMap((line) => {
      const m = IMPORT.exec(line)
      return m ? [m[1]!] : []
    })
}

/** The entry with each @import line replaced by the bytes of the part it names. */
export function kitSheet(): string {
  const lines = readFileSync(ENTRY, 'utf8').split('\n')
  return lines
    .map((line, i) => {
      if (!line.startsWith('@import')) return i < lines.length - 1 ? line + '\n' : line
      const m = IMPORT.exec(line)
      if (!m) throw new Error(`kitSheet: an @import it cannot read: ${line}`)
      return readFileSync(resolve(STYLES, m[1]!), 'utf8')
    })
    .join('')
}
