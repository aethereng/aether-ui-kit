// The gallery's blurbs and notes write code between backticks, and the page draws it as code: no backtick is drawn.
import { describe, expect, it } from 'vitest'
import { COMPONENTS } from '../gallery/meta'
import { words } from '../gallery/highlight'

/** Every text a section draws: its blurb, its detail, and each note in its API tables. */
function texts(): { where: string; text: string }[] {
  const out: { where: string; text: string }[] = []
  for (const c of COMPONENTS) {
    out.push({ where: `${c.id} blurb`, text: c.blurb })
    if (c.detail) out.push({ where: `${c.id} detail`, text: c.detail })
    for (const [key, value] of Object.entries(c)) {
      if (!Array.isArray(value)) continue
      for (const row of value as unknown[]) {
        const note = (row as { note?: unknown } | null)?.note
        if (typeof note === 'string') out.push({ where: `${c.id} ${key} note`, text: note })
      }
    }
  }
  return out
}

describe("the gallery's words", () => {
  it('cuts a line at its backticks and draws the pieces between a pair as code', () => {
    expect(words('Not a `type` on TextField.')).toEqual([
      { code: false, text: 'Not a ' },
      { code: true, text: 'type' },
      { code: false, text: ' on TextField.' },
    ])
    expect(words('no code here')).toEqual([{ code: false, text: 'no code here' }])
  })

  it('pairs every backtick in every blurb, detail and note, so none is drawn', () => {
    const all = texts()
    expect(all.filter((p) => p.text.includes('`')).length).toBeGreaterThan(0)
    const odd = all.filter((p) => (p.text.match(/`/g) ?? []).length % 2 === 1).map((p) => p.where)
    expect(odd).toEqual([])
    for (const p of all) expect(words(p.text).map((w) => w.text).join('')).not.toContain('`')
  })
})
