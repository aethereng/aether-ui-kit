import { describe, it, expect } from 'vitest'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

/* A GUARD OVER THE SUITE, for a failure that is silent by nature.
 *
 * A component can ship, or move directory, and lose its tests without anything going red: the
 * suite still passes, with one fewer file in it. That happened three times: Chip shipped with no
 * test file at all and an accessibility defect that survived months in the control behind every
 * filter rail in both apps; DateField lost its coverage moving out of property-editor/; and
 * Player was skipped knowingly, with `package-contract.test.ts` noting the gap in a comment
 * rather than failing on it.
 *
 * The gallery's pages and API rows are held to the parts by gallery-api.test.ts. */

const HERE = dirname(fileURLToPath(import.meta.url))
const SRC = resolve(HERE, '..')

function walk(dir: string, out: string[] = []): string[] {
  for (const e of readdirSync(dir)) {
    const p = join(dir, e)
    if (statSync(p).isDirectory()) walk(p, out)
    else out.push(p)
  }
  return out
}

const all = walk(SRC)
const testFiles = all.filter((p) => p.includes('__tests__') && p.endsWith('.ts'))
const testText = testFiles.map((p) => readFileSync(p, 'utf8')).join('\n')

/** Every shipped Vue component: the gallery's own files are chrome, not product. */
const components = all
  .filter((p) => p.endsWith('.vue') && !p.includes('gallery'))
  .map((p) => basename(p, '.vue'))

describe('every component is exercised by the suite', () => {
  it.each(components)('%s is mounted by at least one test', (name) => {
    /* Mounted, not merely mentioned: a component named only in a comment is how Player looked
     * covered. `mount(X` is the shape every suite here uses. */
    expect(testText).toContain(`mount(${name}`)
  })

  it('the suite has not quietly shrunk', () => {
    expect(testFiles.length).toBeGreaterThanOrEqual(29)
    expect(components.length).toBeGreaterThanOrEqual(26)
  })
})
