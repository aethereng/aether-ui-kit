import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import SheetGrab from '../SheetGrab.vue'
import { TAP_SLOP } from '../../core/sidePane'

/* The grab handle both sheets draw. It reports a press on its strip as a drag (`move`, then `release` with the
 * distance down) or as a tap (`release` with null); what a drag does is the host's, so these read the events only.
 * A press on a control inside the strip is that control's, and a drag the browser takes back is `cancel`. */

const STRIP = '.aether-sheet-grab'

const mountGrab = (slot?: string, attrs: Record<string, string> = {}) =>
  mount(SheetGrab, { slots: slot === undefined ? {} : { default: slot }, attrs })
type Grab = ReturnType<typeof mountGrab>

/* A PointerEvent built whole: test-utils' trigger sets `button` and `clientY` after building the event, and
 * jsdom has them as getters only. The part emits as it handles the event, so nothing waits on a tick. */
const fire = (w: Grab, at: string, type: string, init: PointerEventInit) =>
  w.get(at).element.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, ...init }))
const down = (w: Grab, y: number, at = STRIP, button = 0) => fire(w, at, 'pointerdown', { pointerId: 1, button, clientY: y })
const move = (w: Grab, y: number, pointerId = 1) => fire(w, STRIP, 'pointermove', { pointerId, clientY: y })
const up = (w: Grab, y: number) => fire(w, STRIP, 'pointerup', { pointerId: 1, clientY: y })
const cancel = (w: Grab) => fire(w, STRIP, 'pointercancel', { pointerId: 1 })

describe('the grab handle', () => {
  it('draws its bar hidden from a screen reader, above the slot', () => {
    const w = mountGrab('<div class="head">Head</div>')
    const children = Array.from(w.get(STRIP).element.children)
    expect(children.map((c) => c.className)).toEqual(['aether-sheet-grab__bar', 'head'])
    expect(w.get('.aether-sheet-grab__bar').attributes('aria-hidden')).toBe('true')
  })

  it('reports a press that moves past the slop as a drag, down from where it was pressed', () => {
    const w = mountGrab()
    down(w, 100)
    move(w, 100 + TAP_SLOP - 1)
    expect(w.emitted('move'), 'a move inside the slop is not a drag yet').toBeUndefined()
    move(w, 130)
    move(w, 90)
    up(w, 160)
    expect(w.emitted('move')).toEqual([[30], [-10]])
    expect(w.emitted('release')).toEqual([[60]])
  })

  it('reports a press that never left the slop as a tap', () => {
    const w = mountGrab()
    down(w, 100)
    move(w, 102)
    up(w, 102)
    expect(w.emitted('move')).toBeUndefined()
    expect(w.emitted('release')).toEqual([[null]])
  })

  it('takes a press on the strip when the host makes the strip itself focusable', () => {
    const w = mountGrab(undefined, { tabindex: '0' })
    expect(w.get(STRIP).attributes('tabindex'), 'precondition: the strip is focusable').toBe('0')
    down(w, 100)
    move(w, 140)
    up(w, 140)
    expect(w.emitted('release')).toEqual([[40]])
  })

  it('leaves a press on a control inside the strip to that control', () => {
    const w = mountGrab('<button type="button" class="close">Close</button>')
    expect(w.get(STRIP).element.contains(w.get('.close').element), 'precondition: the control is inside the strip').toBe(true)
    down(w, 100, '.close')
    move(w, 140)
    up(w, 160)
    expect(w.emitted('move')).toBeUndefined()
    expect(w.emitted('release')).toBeUndefined()
    // the same press on the bar beside it is the strip's
    down(w, 100, '.aether-sheet-grab__bar')
    move(w, 140)
    up(w, 160)
    expect(w.emitted('release')).toEqual([[60]])
  })

  it('leaves a press with a button other than the primary one alone', () => {
    const w = mountGrab()
    down(w, 100, STRIP, 2)
    move(w, 140)
    up(w, 160)
    expect(w.emitted('move')).toBeUndefined()
    expect(w.emitted('release')).toBeUndefined()
    // the same gesture with the primary button is a drag
    down(w, 100)
    move(w, 140)
    up(w, 160)
    expect(w.emitted('release')).toEqual([[60]])
  })

  it('follows only the pointer that pressed', () => {
    const w = mountGrab()
    down(w, 100)
    move(w, 140, 2)
    expect(w.emitted('move')).toBeUndefined()
    // the pressing pointer's move by the same distance is a drag
    move(w, 140)
    expect(w.emitted('move')).toEqual([[40]])
  })

  it('reports a drag the browser takes back as cancel, and ends the press there', () => {
    const w = mountGrab()
    down(w, 100)
    move(w, 140)
    cancel(w)
    expect(w.emitted('cancel'), 'precondition: the drag was cancelled').toEqual([[]])
    up(w, 160)
    expect(w.emitted('release'), 'a press that was cancelled has no release').toBeUndefined()
  })

  it('reports no cancel once the press has ended', () => {
    const w = mountGrab()
    down(w, 100)
    move(w, 140)
    up(w, 140)
    expect(w.emitted('release'), 'precondition: the press ended in its release').toEqual([[40]])
    cancel(w)
    expect(w.emitted('cancel')).toBeUndefined()
  })
})
