import { describe, expect, it } from 'vitest'
import { COLUMN_FROM, heightForKey, nearestHeight, PANEL_FROM, paneForm, SHEET_HEIGHTS, type SheetHeight } from '../sidePane'

describe("a side pane's form", () => {
  it('is a column from 1280 px, a panel from 768 px, and a sheet below that', () => {
    expect([COLUMN_FROM, PANEL_FROM]).toEqual([1280, 768])
    expect([1440, 1280, 1279, 1024, 768, 767, 375, 0].map(paneForm)).toEqual(['column', 'column', 'panel', 'panel', 'panel', 'sheet', 'sheet', 'sheet'])
  })
})

describe("the sheet's heights by key", () => {
  const walk = (from: SheetHeight, key: string) => SHEET_HEIGHTS.map((h) => heightForKey(h, key)).concat(heightForKey(from, key))

  it('grow with Up and shrink with Down, stopping at the ends', () => {
    expect(SHEET_HEIGHTS.map((h) => heightForKey(h, 'ArrowUp'))).toEqual(['half', 'full', 'full'])
    expect(SHEET_HEIGHTS.map((h) => heightForKey(h, 'ArrowDown'))).toEqual(['peek', 'peek', 'half'])
  })

  it('go to the peek on Home and to full on End', () => {
    expect(walk('half', 'Home')).toEqual(['peek', 'peek', 'peek', 'peek'])
    expect(walk('half', 'End')).toEqual(['full', 'full', 'full', 'full'])
  })

  it('step up on Enter and Space, coming round from full to the peek', () => {
    for (const key of ['Enter', ' ']) expect(SHEET_HEIGHTS.map((h) => heightForKey(h, key))).toEqual(['half', 'full', 'peek'])
  })

  it('leave every other key alone', () => {
    for (const key of ['ArrowLeft', 'ArrowRight', 'Tab', 'Escape', 'a', 'PageUp']) expect(heightForKey('half', key)).toBeNull()
  })
})

describe('a dragged sheet', () => {
  const sizes = { peek: 56, half: 300, full: 600 }

  it('settles at the height nearest the size it was let go at', () => {
    expect([0, 56, 150, 200, 299, 440, 460, 700].map((s) => nearestHeight(s, sizes))).toEqual(['peek', 'peek', 'peek', 'half', 'half', 'half', 'full', 'full'])
  })

  it('settles at the shorter of two heights it is exactly between', () => {
    expect(nearestHeight(178, sizes)).toBe('peek')
    expect(nearestHeight(450, sizes)).toBe('half')
  })
})
