// Rows of the gallery's own pages that hold a box beside a line of text: each is set on the middle.
import { describe, expect, it } from 'vitest'
import { cssFileOf, declared, stylesOf } from './sfcRules'

describe('the gallery sets a box beside one line of text on its middle', () => {
  it("centres the copy button on the section's one-line import", () => {
    expect(declared(stylesOf('gallery/GSection.vue'), '.g-import')['align-items']).toBe('center')
  })

  it('starts a tile at the top of its row, so its frame ends where its content ends', () => {
    const app = cssFileOf('gallery/styles/examples.css')
    expect(declared(app, '.g-ex--tile')['align-self']).toBe('flex-start')
    expect(declared(app, '.g-ex--tile-wide')['align-self']).toBe('flex-start')
  })

  it('lets a full-width example narrow to its demo box, so a part wider than the box scrolls inside itself', () => {
    // A flex item does not shrink below its content unless its min-width allows it: RecordTable's
    // example grew to the table's width and the demo box scrolled, taking the table's fixed columns with it.
    const full = declared(cssFileOf('gallery/styles/examples.css'), '.g-ex--full')
    expect(full['flex-basis']).toBe('100%')
    expect(full['min-width']).toMatch(/^0(px)?$/)
  })

  it("centres CopyButton on the line of words it copies, in CopyButton's example", () => {
    expect(declared(stylesOf('gallery/examples/CopyButtonExample.vue'), '.g-cb-line')['align-items']).toBe('center')
  })
})
