import { describe, it, expect } from 'vitest'
import { disabledHint, firstItem, focusableItems, isTypeaheadKey, lastItem, menuKey, typeahead } from '../menu'
import type { MenuItem } from '../menu'

/* The File menu from a real consumer: five actions, one conditionally disabled, one separator. */
const items: MenuItem[] = [
  { id: 'new', label: 'New model' },
  { id: 'open', label: 'Open…' },
  { id: 'sep1', label: '', separator: true },
  { id: 'save', label: 'Save' },
  { id: 'saveas', label: 'Save as…', disabled: true },
  { id: 'export', label: 'Export IFC' },
]

describe('focusable items', () => {
  it('excludes separators and disabled rows', () => {
    expect(focusableItems(items).map((i) => i.id)).toEqual(['new', 'open', 'save', 'export'])
  })
  it('reports the ends of the focusable list, not of the rendered one', () => {
    expect(firstItem(items)).toBe('new')
    expect(lastItem(items)).toBe('export')
  })
  it('handles a list with nothing reachable in it', () => {
    const dead: MenuItem[] = [{ id: 's', label: '', separator: true }, { id: 'd', label: 'x', disabled: true }]
    expect(firstItem(dead)).toBeNull()
    expect(menuKey(dead, 'ArrowDown', null)).toEqual({ kind: 'none' })
  })
})

/* A More menu's foot: a caption, a link, and words under a separator that say how the answer was made. */
const foot: MenuItem[] = [
  { id: 'head', label: 'Help', text: 'heading' },
  { id: 'docs', label: 'Docs' },
  { id: 'theme', label: 'Theme' },
  { id: 'sep', label: '', separator: true },
  { id: 'method', label: 'Linear static, small displacements', text: 'note' },
  { id: 'build', label: 'Build 1.2.0', text: 'note' },
]

describe('text rows', () => {
  it('are rendered rows that no cursor lands on', () => {
    expect(focusableItems(foot).map((i) => i.id)).toEqual(['docs', 'theme'])
    expect([firstItem(foot), lastItem(foot)]).toEqual(['docs', 'theme'])
  })
  it('are passed by the arrows in both directions, and by the wrap', () => {
    expect(menuKey(foot, 'ArrowDown', 'theme')).toEqual({ kind: 'move', id: 'docs' })
    expect(menuKey(foot, 'ArrowUp', 'docs')).toEqual({ kind: 'move', id: 'theme' })
    expect(menuKey(foot, 'End', 'docs')).toEqual({ kind: 'move', id: 'theme' })
  })
  it('never activate, even with the cursor on one', () => {
    expect(menuKey(foot, 'Enter', 'method')).toEqual({ kind: 'none' })
    expect(menuKey(foot, ' ', 'head')).toEqual({ kind: 'none' })
  })
  it('are not reached by typeahead over the focusable items', () => {
    expect(typeahead(focusableItems(foot), 'l', 'docs')).toBeNull()
    expect(typeahead(focusableItems(foot), 't', 'docs')).toBe('theme')
  })
})

/* A Publish menu: one disabled item says why it cannot be picked, one is disabled with nothing to say,
   and one enabled item carries a hint it has no use for. */
const hinted: MenuItem[] = [
  { id: 'draft', label: 'Save draft', hint: 'Nothing to explain' },
  { id: 'publish', label: 'Publish', disabled: true, hint: 'Add a title first' },
  { id: 'archive', label: 'Archive', disabled: true },
  { id: 'share', label: 'Share' },
]

describe('disabled items with a hint', () => {
  it('are landed on by the arrows, Home/End and typeahead, while a disabled item without one is skipped', () => {
    expect(focusableItems(hinted).map((i) => i.id)).toEqual(['draft', 'publish', 'share'])
    expect(menuKey(hinted, 'ArrowDown', 'draft')).toEqual({ kind: 'move', id: 'publish' })
    expect(menuKey(hinted, 'ArrowDown', 'publish')).toEqual({ kind: 'move', id: 'share' })
    expect(menuKey(hinted, 'ArrowUp', 'share')).toEqual({ kind: 'move', id: 'publish' })
    expect(typeahead(focusableItems(hinted), 'p', 'draft')).toBe('publish')
    expect(typeahead(focusableItems(hinted), 'a', 'draft')).toBeNull()
  })
  it('are never activated', () => {
    expect(menuKey(hinted, 'Enter', 'publish')).toEqual({ kind: 'none' })
    expect(menuKey(hinted, ' ', 'publish')).toEqual({ kind: 'none' })
  })
  it('draw their hint only while disabled', () => {
    expect(hinted.map(disabledHint)).toEqual([undefined, 'Add a title first', undefined, undefined])
  })
  it('take an empty hint as none', () => {
    expect(focusableItems([{ id: 'x', label: 'X', disabled: true, hint: '' }])).toEqual([])
  })
})

describe('menuKey: movement', () => {
  it('skips a disabled item', () => {
    /* THE case. A cursor that lands on a disabled row and does nothing reads as a broken menu:
     * the user presses Down, something appears to happen, and Enter is ignored. */
    expect(menuKey(items, 'ArrowDown', 'save')).toEqual({ kind: 'move', id: 'export' })
  })

  it('skips a separator too', () => {
    expect(menuKey(items, 'ArrowDown', 'open')).toEqual({ kind: 'move', id: 'save' })
  })

  it('wraps in both directions', () => {
    // Unlike a tree, where the end of the list is the end of a structure.
    expect(menuKey(items, 'ArrowDown', 'export')).toEqual({ kind: 'move', id: 'new' })
    expect(menuKey(items, 'ArrowUp', 'new')).toEqual({ kind: 'move', id: 'export' })
  })

  it('opens onto the near end when there is no cursor yet', () => {
    // Down from the trigger lands on the first item; Up lands on the last.
    expect(menuKey(items, 'ArrowDown', null)).toEqual({ kind: 'move', id: 'new' })
    expect(menuKey(items, 'ArrowUp', null)).toEqual({ kind: 'move', id: 'export' })
  })

  it('Home and End reach the focusable ends', () => {
    expect(menuKey(items, 'Home', 'save')).toEqual({ kind: 'move', id: 'new' })
    // Not 'saveas', which is disabled and last in the rendered order.
    expect(menuKey(items, 'End', 'new')).toEqual({ kind: 'move', id: 'export' })
  })

  it('recovers when the cursor names an item that is gone', () => {
    expect(menuKey(items, 'ArrowDown', 'deleted')).toEqual({ kind: 'move', id: 'new' })
  })
})

describe('menuKey: activation and dismissal', () => {
  it('activates on Enter and Space', () => {
    expect(menuKey(items, 'Enter', 'save')).toEqual({ kind: 'activate', id: 'save' })
    expect(menuKey(items, ' ', 'save')).toEqual({ kind: 'activate', id: 'save' })
  })

  it('refuses to activate a disabled item even with the cursor on it', () => {
    // Belt and braces: movement should never put the cursor here, and if it does, nothing fires.
    expect(menuKey(items, 'Enter', 'saveas')).toEqual({ kind: 'none' })
    expect(menuKey(items, 'Enter', 'sep1')).toEqual({ kind: 'none' })
  })

  it('never returns activate without an id', () => {
    /* A caller destructuring `id` and dispatching on it would fire an action for `undefined`. */
    const r = menuKey(items, 'Enter', null)
    expect(r.kind).toBe('none')
    expect(r.id).toBeUndefined()
  })

  it('closes on both Escape and Tab', () => {
    /* Tab closing is the one people leave out, and it leaves an orphaned surface floating over the
     * page after focus has walked out from under it. */
    expect(menuKey(items, 'Escape', 'save')).toEqual({ kind: 'close' })
    expect(menuKey(items, 'Tab', 'save')).toEqual({ kind: 'close' })
  })

  it('ignores keys it has no opinion about', () => {
    expect(menuKey(items, 'F5', 'save')).toEqual({ kind: 'none' })
    expect(menuKey(items, 'ArrowRight', 'save')).toEqual({ kind: 'none' })
  })
})

describe('typeahead over menu items', () => {
  it('works on MenuItem', () => {
    expect(typeahead(items, 's', 'new')).toBe('save')
  })

  it('cycles through matches on a repeated letter instead of sticking', () => {
    expect(typeahead(items, 's', 'save')).toBe('saveas')
  })

  it('finds nothing for a query no label starts with', () => {
    expect(typeahead(items, 'zz', 'new')).toBeNull()
  })
})

/* Any list of id and label: what a caller with rows of its own passes. */
const rows = [
  { id: 'shared', label: 'shared' },
  { id: 'company', label: 'company.md' },
  { id: 'glossary', label: 'glossary.md' },
  { id: 'technical', label: 'technical' },
  { id: 'readme', label: 'README.md' },
]

describe('typeahead over plain rows', () => {
  it('jumps to the next match after the cursor', () => {
    expect(typeahead(rows, 'g', 'shared')).toBe('glossary')
  })

  it('is case-insensitive and matches a prefix', () => {
    expect(typeahead(rows, 'READ', 'shared')).toBe('readme')
  })

  it('wraps past the end', () => {
    expect(typeahead(rows, 's', 'readme')).toBe('shared')
  })

  it('cycles through the matches when the same letter repeats', () => {
    // Searching from the row AFTER the cursor is what makes this work; searching from the cursor
    // itself returns the cursor forever.
    const two = [
      { id: 'a1', label: 'alpha' },
      { id: 'a2', label: 'anchor' },
      { id: 'b1', label: 'beta' },
    ]
    expect(typeahead(two, 'a', 'a1')).toBe('a2')
    expect(typeahead(two, 'a', 'a2')).toBe('a1')
  })

  it('returns null for no match and for an empty query', () => {
    expect(typeahead(rows, 'zzz', 'shared')).toBeNull()
    expect(typeahead(rows, '', 'shared')).toBeNull()
  })
})

describe('isTypeaheadKey', () => {
  it('takes single printable characters', () => {
    expect(isTypeaheadKey('a')).toBe(true)
    expect(isTypeaheadKey('7')).toBe(true)
  })
  it('rejects named keys and space', () => {
    // Space activates; treating it as typeahead would make it impossible to press an item.
    expect(isTypeaheadKey(' ')).toBe(false)
    expect(isTypeaheadKey('ArrowDown')).toBe(false)
    expect(isTypeaheadKey('Escape')).toBe(false)
  })
})
