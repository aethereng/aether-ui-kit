// Rows of the gallery's own pages that hold a box beside a line of text: each is set on the middle.
import { describe, expect, it } from 'vitest'
import { declared, stylesOf } from './sfcRules'

describe('the gallery sets a box beside one line of text on its middle', () => {
  it("centres the copy button on the section's one-line import", () => {
    expect(declared(stylesOf('gallery/GSection.vue'), '.g-import')['align-items']).toBe('center')
  })

  it('starts a tile at the top of its row, so its frame ends where its content ends', () => {
    const app = stylesOf('gallery/App.vue')
    expect(declared(app, '.g-ex--tile')['align-self']).toBe('flex-start')
    expect(declared(app, '.g-ex--tile-wide')['align-self']).toBe('flex-start')
  })

  it("centres CopyButton on the line of words it copies, in CopyButton's example", () => {
    expect(declared(stylesOf('gallery/examples/CopyButtonExample.vue'), '.g-cb-line')['align-items']).toBe('center')
  })
})
