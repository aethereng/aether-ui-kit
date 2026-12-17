// @vitest-environment node
// The width of a Select's open panel, drawn in a browser: at least its field's width, as wide as its longest option, and no wider
// than the room from its field to the edge the page draws to less a 16 px gutter, a scrollbar excluded, a row longer than that
// ending in an ellipsis. jsdom lays nothing out, so this
// renders Select with Vue's server renderer, opens each list in a headless Chrome over the DevTools protocol and reads the boxes.
// With no Chrome, or a Chrome without `appearance: base-select`, the test fails: a width it did not read is not a pass.
import { spawn } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { beforeAll, describe, expect, it } from 'vitest'
import { createSSRApp, h } from 'vue'
import { compileStyle, parse } from 'vue/compiler-sfc'
import { renderToString } from 'vue/server-renderer'
import Select from '../Select.vue'
import { kitSheet } from '../../../__tests__/kitSheet'

const CSS = kitSheet()
/** The prefix of the Chrome profile folder each run makes in the system's temp folder. */
const PROFILE_PREFIX = 'kit-select-width-'
const CHROME = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find((p) => p && existsSync(p))

/** Words repeated `n` times: an option whose drawn width grows with n. */
const words = (n: number) => Array.from({ length: n }, () => 'Long model name').join(' ')
/** Each case: where its field sits, how wide it is, and its options. The field is 200 or 150 px wide, or 580 px in the wide case.
 *  A case with `end` is moved before it is read, to where its list, grown right, would end that many gutters from the edge
 *  the page draws to, found from what the page reads: see widths(). */
const CASES: Record<string, { place: string; options: string[]; end?: number }> = {
  fits: { place: 'left: 20px; width: 200px', options: ['One', 'Two'] },
  grows: { place: 'left: 20px; width: 200px', options: ['One', words(3)] },
  stops: { place: 'left: 20px; width: 200px', options: ['One', words(12)] },
  'against the right edge': { place: 'right: 20px; width: 150px', options: ['One', words(3)] },
  'in the middle': { place: 'left: 300px; width: 150px', options: ['One', words(12)] },
  'right of the middle': { place: 'left: 450px; width: 150px', options: ['One', words(12)] },
  'in the middle, high': { place: 'top: 20px; left: 300px; width: 150px', options: ['One', words(12)] },
  'right of the middle, high': { place: 'top: 80px; left: 450px; width: 150px', options: ['One', words(12)] },
  // 4 px from the window's left edge, where a list could run wider than the room less the gutter only if a cap kept it short of it
  'at the left edge': { place: 'top: 200px; left: 4px; width: 150px', options: ['One', words(12)] },
  // wider than half the window, its right edge 4 px from the window's: no room to its right for even its own width
  wide: { place: 'top: 380px; right: 4px; width: 580px', options: ['One', words(12)] },
  // moved to where its list, grown right, would end halfway into the gutter, from the list's width, the gutter and the width
  // the page draws to, each read in the browser: a place typed here held on one machine's window and font only
  'into the gutter': { place: 'top: 140px; left: 20px; width: 150px', options: ['One', words(3)], end: 0.5 },
  // the same list moved to end half a gutter short of the gutter, where it grows right as before
  'short of the gutter': { place: 'top: 260px; left: 20px; width: 150px', options: ['One', words(3)], end: 1.5 },
  'near the bottom': { place: 'top: auto; bottom: 24px; left: 20px; width: 200px', options: ['One', 'Two'] },
}

/** Select's own scoped style, compiled for the scope id its server-rendered markup carries. */
function scopedStyle(html: string): string {
  const id = /\bdata-v-[0-9a-f]+/.exec(html)?.[0]
  if (!id) throw new Error('Select rendered no scope id')
  const path = fileURLToPath(new URL('../Select.vue', import.meta.url))
  return parse(readFileSync(path, 'utf8'))
    .descriptor.styles.map((s) => compileStyle({ source: s.content, filename: path, id, scoped: s.scoped }).code)
    .join('\n')
}

/** The page of every case, or of the cases named in `only`; with `scrollbar`, a page taller than the window, so the window
 *  draws a vertical scrollbar; with `font`, the page's text in that font family. The closed field is on the page of every
 *  case with no scrollbar. */
async function page({ scrollbar = false, only, font }: { scrollbar?: boolean; only?: string[]; font?: string } = {}): Promise<string> {
  const rows: string[] = []
  let style = ''
  let top = 20
  for (const [name, c] of Object.entries(CASES)) {
    if (only && !only.includes(name)) continue
    const options = c.options.map((label, i) => ({ value: String(i), label }))
    const html = await renderToString(createSSRApp({ render: () => h(Select, { modelValue: '0', options }) }))
    style ||= scopedStyle(html)
    rows.push(`<div style="position: absolute; top: ${top}px; ${c.place}" data-case="${name}">${html}</div>`)
    top += 120
  }
  const tall = scrollbar ? '<div style="height: 3000px"></div>' : ''
  // On the page with no scrollbar, a closed field whose chosen option is longer than it, between two buttons for Tab
  const closed = scrollbar || only
    ? ''
    : `<div data-closed style="position: absolute; top: 320px; left: 250px; display: flex; gap: 8px; align-items: center">
        <button id="before">Before</button>
        <div style="width: 220px">${await renderToString(createSSRApp({ render: () => h(Select, { id: 'closed', modelValue: '2', options: CLOSED }) }))}</div>
        <button id="after">After</button></div>`
  const family = font ? ` font-family: ${font}` : ''
  return `<!doctype html><html><head><style>${CSS}</style><style>${style}</style></head><body style="margin: 0;${family}">${rows.join('')}${closed}${tall}</body></html>`
}

/** The closed field's options: the chosen one, the third, is longer than its 220 px field with its subtitle. */
const CLOSED = [
  { value: '0', label: 'Self weight' },
  { value: '1', label: 'Imposed load, office' },
  { value: '2', label: 'HEB 300 column C-14', subtitle: 'gridline 7, level 3, transfer storey' },
]

/** What the closed field draws, where Tab takes the focus from the button before it, what its keys do, and its role. */
type Closed = {
  field: { height: number; text: string | null; whole: number; drawn: number; overflow: string }
  tabs: string[]
  keys: Record<string, unknown>
  ax: Record<'select' | 'button', { ignored: boolean; role?: { value: string }; name?: { value: string }; value?: { value: string } } | undefined>
}

type Box = { left: number; right: number; top: number; bottom: number; width: number }
/** `viewport` is the window's width, a scrollbar included; `visible` is the width a page draws in, without one. `margin` is
 *  the open panel's inline margins in the place the browser took, where the kit's gutter is; `font` the field's font family.
 *  A case that was moved has `first`: what it read where it stood before the move. */
type Read = {
  field: Box
  panel: Box
  viewport: number
  visible: number
  margin: { left: number; right: number }
  font: string
  rows: { whole: number; drawn: number; overflow: string }[]
  first?: Read
}

type Reply = { result?: { value?: unknown }; exceptionDetails?: unknown } | undefined
/** A headless Chrome's page over the DevTools protocol: `send` a method, or `evaluate` an expression in the page. */
type Chrome = { send: (method: string, params: object) => Promise<Reply>; evaluate: (expression: string, userGesture?: boolean) => Promise<unknown> }

const frames = 'new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(true))))'

/** Opens one headless Chrome, hands its page to `use`, and closes Chrome whatever `use` does. One Chrome serves every page
 *  of the file: on a loaded machine a Chrome can take 10 s to exit and its profile 15 s more to come free, and paid once
 *  per page that wait outran the hook's limit. */
async function withChrome<T>(use: (chrome: Chrome) => Promise<T>): Promise<T> {
  if (!CHROME) throw new Error('no Chrome found; set CHROME to its path')
  removeLeftProfiles()
  const profile = mkdtempSync(join(tmpdir(), PROFILE_PREFIX))
  const proc = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--window-size=800,800', 'about:blank'], { stdio: 'ignore' })
  try {
    let target: { webSocketDebuggerUrl: string } | undefined
    for (let i = 0; i < 100 && !target; i++) {
      try {
        target = ((await (await fetch(`http://127.0.0.1:${devToolsPort(profile)}/json`)).json()) as { type: string; webSocketDebuggerUrl: string }[]).find((t) => t.type === 'page')
      } catch {
        // not listening yet
      }
      if (!target) await new Promise((r) => setTimeout(r, 100))
    }
    if (!target) throw new Error('Chrome opened no page')
    const ws = new WebSocket(target.webSocketDebuggerUrl)
    await new Promise((resolve, reject) => ((ws.onopen = resolve), (ws.onerror = reject)))
    let id = 0
    const pending = new Map<number, (v: Reply) => void>()
    ws.onmessage = (ev) => {
      const m = JSON.parse(String(ev.data))
      pending.get(m.id)?.(m.result)
      pending.delete(m.id)
    }
    const send = (method: string, params: object) =>
      new Promise<Reply>((resolve) => {
        pending.set(++id, resolve)
        ws.send(JSON.stringify({ id, method, params }))
      })
    // userGesture: showPicker() opens a list only from a user's action, and this marks the call as one
    const evaluate = async (expression: string, userGesture = false) => {
      const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture })
      if (r?.exceptionDetails) throw new Error(`the page threw: ${JSON.stringify(r.exceptionDetails).slice(0, 300)}`)
      return r?.result?.value
    }
    const result = await use({ send, evaluate })
    ws.send(JSON.stringify({ id: ++id, method: 'Browser.close' }))
    return result
  } finally {
    // Chrome holds its profile folder until it has exited, which on a loaded machine takes seconds.
    const exited = new Promise((r) => (proc.exitCode !== null ? r(null) : proc.once('exit', r)))
    await Promise.race([exited, new Promise((r) => setTimeout(r, 10_000))])
    proc.kill()
    await removeWhenFree(profile)
  }
}

/** Draws a page in Chrome's page as a new document, opens each case's list, one at a time, and returns its field, its panel
 *  and its rows. With `width`, the page is drawn at that viewport width through the DevTools protocol, whatever the window
 *  gives; with none, at the window's own. */
async function widths({ send, evaluate }: Chrome, html: string, { width }: { width?: number } = {}): Promise<{ supported: boolean; read: Record<string, Read>; closed?: Closed }> {
  // a new document in a new window, so nothing an earlier page set carries over; the mark set below proves it
  await send('Page.navigate', { url: 'about:blank' })
  if (await evaluate(`'kitDrawn' in window`)) throw new Error('the page drawn before was not replaced')
  if (width) await send('Emulation.setDeviceMetricsOverride', { width, height: 800, deviceScaleFactor: 1, mobile: false })
  else await send('Emulation.clearDeviceMetricsOverride', {})
  await evaluate(`document.open(); document.write(${JSON.stringify(html)}); document.close(); window.kitDrawn = true; document.fonts.ready.then(() => true)`)
  const supported = (await evaluate(`CSS.supports('appearance', 'base-select')`)) as boolean
  /** Opens the list of one case, reads its field, its panel and its rows, and closes it. */
  const open = async (name: string): Promise<Read> => {
    const select = `document.querySelector('[data-case="${name}"] select')`
    await evaluate(`${select}.showPicker(); ${frames}`, true)
    if (!(await evaluate(`${select}.matches(':open')`))) throw new Error(`the list of "${name}" did not open`)
    const r = (await evaluate(`(() => {
      const s = ${select}, f = s.getBoundingClientRect(), p = getComputedStyle(s, '::picker(select)')
      const rows = [...s.querySelectorAll('option')]
      // the panel's edges: its rows', out by the panel's padding and border
      const out = parseFloat(p.paddingLeft) + parseFloat(p.borderLeftWidth)
      const r = rows[0].getBoundingClientRect(), last = rows[rows.length - 1].getBoundingClientRect()
      return {
        field: { left: f.left, right: f.right, top: f.top, bottom: f.bottom, width: f.width },
        panel: { left: r.left - out, right: r.right + out, top: r.top - out, bottom: last.bottom + out, width: parseFloat(p.width) },
        viewport: innerWidth,
        visible: document.documentElement.clientWidth,
        margin: { left: parseFloat(p.marginLeft), right: parseFloat(p.marginRight) },
        font: getComputedStyle(s).fontFamily,
        rows: rows.map((o) => ({ whole: o.scrollWidth, drawn: o.clientWidth, overflow: getComputedStyle(o).textOverflow })),
      }
    })()`)) as Read
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 })
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 })
    await evaluate(frames)
    if (await evaluate(`${select}.matches(':open')`)) throw new Error(`the list of "${name}" did not close`)
    return r
  }
  const read: Record<string, Read> = {}
  // the cases this page holds, in its order
  for (const name of (await evaluate(`[...document.querySelectorAll('[data-case]')].map((e) => e.dataset.case)`)) as string[]) {
    const end = CASES[name]!.end
    if (end === undefined) {
      read[name] = await open(name)
      continue
    }
    // Its list, grown right from a field with room: the list's own width and the gutter at its end. The field then moves
    // to where that list, grown right, would end `end` gutters from the edge, and the list is opened again.
    const first = await open(name)
    const left = first.visible - end * first.margin.right - first.panel.width
    await evaluate(`document.querySelector('[data-case="${name}"]').style.left = '${left}px'; ${frames}`)
    read[name] = { ...(await open(name)), first }
  }
  let closed: Closed | undefined
  if (html.includes('data-closed')) {
    const select = `document.querySelector('#closed')`
    const key = async (key: string, code: string, keyCode: number, text?: string, modifiers = 0) => {
      await send('Input.dispatchKeyEvent', { type: text ? 'keyDown' : 'rawKeyDown', key, code, windowsVirtualKeyCode: keyCode, text, modifiers })
      await send('Input.dispatchKeyEvent', { type: 'keyUp', key, code, windowsVirtualKeyCode: keyCode, modifiers })
      await evaluate(frames)
    }
    const state = () => evaluate(`(() => { const s = ${select}; return { open: s.matches(':open'), value: s.value, text: s.querySelector('selectedcontent')?.textContent ?? null, focused: document.activeElement === s } })()`)
    // A server-rendered select shows its first option, so the chosen one is set as Vue sets it in a browser: by script
    await evaluate(`${select}.value = '2'; ${frames}`)
    const field = (await evaluate(`(() => {
      const s = ${select}, b = s.querySelector('button') ?? s
      return { height: s.getBoundingClientRect().height, text: s.querySelector('selectedcontent')?.textContent ?? null, whole: b.scrollWidth, drawn: b.clientWidth, overflow: getComputedStyle(b).textOverflow }
    })()`)) as Closed['field']
    // the accessibility tree's node for the select and for its button
    const doc = (await send('DOM.getDocument', { depth: 0 })) as unknown as { root: { nodeId: number } }
    const node = async (selector: string) => {
      // a selector that finds nothing has no node: undefined, which the tests below name
      const found = (await send('DOM.querySelector', { nodeId: doc.root.nodeId, selector })) as unknown as { nodeId: number } | undefined
      if (!found?.nodeId) return undefined
      return ((await send('Accessibility.getPartialAXTree', { nodeId: found.nodeId, fetchRelatives: false })) as unknown as { nodes: Closed['ax']['select'][] } | undefined)?.nodes[0]
    }
    const ax = { select: await node('#closed'), button: await node('#closed button') }
    // Tab and Shift+Tab from the button before the field, naming the element that has the focus after each
    await evaluate(`document.getElementById('before').focus()`)
    const tabs: string[] = []
    for (const shift of [0, 0, 8, 8]) {
      await key('Tab', 'Tab', 9, undefined, shift)
      tabs.push((await evaluate(`document.activeElement.id || document.activeElement.tagName`)) as string)
    }
    // the keys, from the field with the focus: Space, Escape, Enter, then ArrowUp and Enter in the open list
    await evaluate(`${select}.focus()`)
    const enter = String.fromCharCode(13)
    const keys: Record<string, unknown> = {}
    await key(' ', 'Space', 32, ' ')
    keys.space = await state()
    await key('Escape', 'Escape', 27)
    keys.escape = await state()
    await key('Enter', 'Enter', 13, enter)
    keys.enter = await state()
    if (!(keys.enter as { open: boolean }).open) await key(' ', 'Space', 32, ' ')
    await key('ArrowUp', 'ArrowUp', 38)
    await key('Enter', 'Enter', 13, enter)
    keys.chosen = await state()
    closed = { field, tabs, keys, ax }
  }
  return { supported, read, closed }
}

/** The DevTools port this run's Chrome took. Asked for port 0, Chrome picks a free one and writes it on the first line of
 *  DevToolsActivePort in its profile folder. A port chosen at random here could be one another browser test's Chrome
 *  already held, running at the same time: this run then drove that test's page, and the two broke each other. */
function devToolsPort(profile: string): string {
  return readFileSync(join(profile, 'DevToolsActivePort'), 'utf8').split('\n')[0]!.trim()
}

/** Removes a folder, trying again while another process still holds a file in it, for 20 seconds at
 *  most; past that it is named and left, and the next run removes it (removeLeftProfiles). */
async function removeWhenFree(dir: string): Promise<void> {
  for (let waited = 0; ; waited += 250) {
    try {
      rmSync(dir, { recursive: true, force: true })
      return
    } catch (e) {
      if (waited >= 20_000) {
        console.warn(`left ${dir}, still held after 20 s: ${(e as Error).message}`)
        return
      }
      await new Promise((r) => setTimeout(r, 250))
    }
  }
}

/** Removes the profiles an earlier run of this test left, by their prefix, once they are an hour old,
 *  so a run going at the same time keeps its own. */
function removeLeftProfiles(): void {
  for (const name of readdirSync(tmpdir())) {
    if (!name.startsWith(PROFILE_PREFIX)) continue
    const dir = join(tmpdir(), name)
    try {
      if (Date.now() - statSync(dir).mtimeMs > 3_600_000) rmSync(dir, { recursive: true, force: true })
    } catch {
      // still held: the next run tries again
    }
  }
}

describe('a Select drawn: the width of its open panel, and its closed field', () => {
  let supported: boolean
  /** Every case on a page with no scrollbar, and on one taller than the window, with a vertical scrollbar. */
  let read: Record<string, Read>
  let scrolled: Record<string, Read>
  let closed: Closed
  const pages = () => ({ 'no scrollbar': read, 'a scrollbar': scrolled })
  /** The kit's gutter between a long list and the edge the page draws to. The tests read the gutter a list keeps from its
   *  panel's margin, measure against what they read, and hold what they read to this. */
  const GUTTER = 16
  /** Conditions that differ from one machine to the next, each set here for the case moved into the gutter: a viewport
   *  the window's frame takes nothing from, a narrower one, and text in a font of other widths. */
  const SEEDS: Record<string, { width?: number; font?: string }> = {
    // where the typed place failed on a machine whose window gave 782 px and whose default font drew the list in Arial
    'a sans-serif font, a viewport of 782 px': { width: 782, font: 'sans-serif' },
    'a viewport of 800 px': { width: 800 },
    'a viewport of 760 px': { width: 760 },
    'a viewport of 700 px': { width: 700 },
    'a sans-serif font': { font: 'sans-serif' },
    'a sans-serif font, a viewport of 760 px': { width: 760, font: 'sans-serif' },
  }
  const MOVED = ['into the gutter', 'short of the gutter']
  let seeded: Record<string, Record<string, Read>>
  /** The width of the moved case's long option, its words drawn at 16 px in the page's own font and in each font a seed
   *  sets, read in Chrome. A machine can resolve both families to one installed face. */
  let fontWidths: { own: number; set: Record<string, number> }
  beforeAll(async () => {
    await withChrome(async (chrome) => {
      ;({ supported, read, closed: closed! } = await widths(chrome, await page()))
      ;({ read: scrolled } = await widths(chrome, await page({ scrollbar: true })))
      seeded = {}
      for (const [seed, { width, font }] of Object.entries(SEEDS)) seeded[seed] = (await widths(chrome, await page({ only: MOVED, font }), { width })).read
      const measure = (family: string) =>
        `(() => { const c = document.createElement('canvas').getContext('2d'); c.font = '16px ' + ${JSON.stringify(family)}; return c.measureText(${JSON.stringify(CASES['into the gutter']!.options[1])}).width })()`
      const fonts = [...new Set(Object.values(SEEDS).flatMap((s) => (s.font ? [s.font] : [])))]
      fontWidths = { own: (await chrome.evaluate(measure(read['into the gutter']!.font))) as number, set: {} }
      for (const f of fonts) fontWidths.set[f] = (await chrome.evaluate(measure(f))) as number
    })
  }, 150_000)

  it('draws every case in a Chrome that styles the list, on a page with no scrollbar and on one with a scrollbar', () => {
    expect(supported, 'appearance: base-select, without which the kit leaves the native list alone').toBe(true)
    expect(Object.keys(read)).toEqual(Object.keys(CASES))
    expect(Object.keys(scrolled)).toEqual(Object.keys(CASES))
    expect(read.stops!.visible, 'no scrollbar').toBe(read.stops!.viewport)
    expect(scrolled.stops!.visible, 'a scrollbar takes part of the window').toBeLessThan(scrolled.stops!.viewport)
  })

  it('is the field’s width when every option fits in it, 4 px under it', () => {
    const { field, panel } = read.fits!
    expect(panel.width).toBeCloseTo(field.width, 1)
    expect(panel.left).toBeCloseTo(field.left, 1)
    expect(panel.top - field.bottom).toBeCloseTo(4, 1)
  })

  it('opens 4 px above a field with no room under it, at the field’s width', () => {
    const { field, panel } = read['near the bottom']!
    expect(panel.bottom, 'the list is above its field').toBeLessThanOrEqual(field.top)
    expect(field.top - panel.bottom).toBeCloseTo(4, 1)
    expect(panel.left).toBeCloseTo(field.left, 1)
    expect(panel.width).toBeCloseTo(field.width, 1)
  })

  it('grows past the field to its longest option, which it draws whole', () => {
    const { field, panel, rows } = read.grows!
    expect(panel.width).toBeGreaterThan(field.width + 50)
    expect(panel.left).toBeCloseTo(field.left, 1)
    for (const row of rows) expect(row.whole, 'a row is not cut').toBeLessThanOrEqual(row.drawn)
  })

  it('stops a gutter short of the edge the page draws to, with a scrollbar or without, the longer row ending in an ellipsis', () => {
    for (const [on, cases] of Object.entries(pages()))
      for (const name of ['stops', 'at the left edge'] as const) {
        const { field, panel, visible, margin, rows } = cases[name]!
        expect(margin.right, `${name}, ${on}: the gutter at its end`).toBe(GUTTER)
        expect(panel.left, `${name}, ${on}`).toBeCloseTo(field.left, 1)
        expect(panel.right, `${name}, ${on}`).toBeCloseTo(visible - margin.right, 1)
        const long = rows[1]!
        expect(long.whole, `${name}, ${on}: the row is longer than the panel`).toBeGreaterThan(long.drawn)
        expect(long.overflow, `${name}, ${on}`).toBe('ellipsis')
      }
  })

  // A field low in the window has its list above it, and one high in the window below it, 4 px from it either way.
  const SIDES = { 'in the middle': 'above', 'in the middle, high': 'below', 'right of the middle': 'above', 'right of the middle, high': 'below' } as const
  const gap = ({ field, panel }: Read, name: keyof typeof SIDES) => (SIDES[name] === 'below' ? panel.top - field.bottom : field.top - panel.bottom)

  it('opens against a field in the middle, with no room on either side, and stops a gutter short of the edge', () => {
    // neither growing right nor left fits: the list runs from the field's left edge to the viewport's right, less the gutter
    for (const [on, cases] of Object.entries(pages()))
      for (const name of ['in the middle', 'in the middle, high'] as const) {
        const { field, panel, visible, margin, rows } = cases[name]!
        expect(margin.right, `${name}, ${on}: the gutter at its end`).toBe(GUTTER)
        expect(panel.left, `${name}, ${on}`).toBeCloseTo(field.left, 1)
        expect(panel.right, `${name}, ${on}`).toBeCloseTo(visible - margin.right, 1)
        expect(gap(cases[name]!, name), `${name}, ${on}: 4 px ${SIDES[name]} its field`).toBeCloseTo(4, 1)
        expect(rows[1]!.whole, `${name}, ${on}`).toBeGreaterThan(rows[1]!.drawn)
        expect(rows[1]!.overflow, `${name}, ${on}`).toBe('ellipsis')
      }
  })

  it('opens leftward against a field right of the middle, with no room on either side', () => {
    for (const [on, cases] of Object.entries(pages()))
      for (const name of ['right of the middle', 'right of the middle, high'] as const) {
        const { field, panel, margin, rows } = cases[name]!
        expect(margin.left, `${name}, ${on}: the gutter at its start`).toBe(GUTTER)
        expect(panel.right, `${name}, ${on}`).toBeCloseTo(field.right, 1)
        expect(panel.left, `${name}, ${on}`).toBeCloseTo(margin.left, 1)
        expect(gap(cases[name]!, name), `${name}, ${on}: 4 px ${SIDES[name]} its field`).toBeCloseTo(4, 1)
        expect(rows[1]!.whole, `${name}, ${on}`).toBeGreaterThan(rows[1]!.drawn)
        expect(rows[1]!.overflow, `${name}, ${on}`).toBe('ellipsis')
      }
  })

  it('opens leftward against a field wider than half the window whose right edge is in the gutter', () => {
    for (const [on, cases] of Object.entries(pages())) {
      const { field, panel, visible, margin, rows } = cases.wide!
      expect(field.width, `${on}: wider than half the window`).toBeGreaterThan(visible / 2)
      expect(visible - field.right, `${on}: its right edge in the gutter`).toBeLessThan(GUTTER)
      expect(margin.left, `${on}: the gutter at its start`).toBe(GUTTER)
      expect(panel.right, on).toBeCloseTo(field.right, 1)
      expect(panel.left, on).toBeCloseTo(margin.left, 1)
      expect(rows[1]!.whole, on).toBeGreaterThan(rows[1]!.drawn)
      expect(rows[1]!.overflow, on).toBe('ellipsis')
    }
  })

  /** What a moved case's place was found from: its list grown right from a field with room, every row whole, the kit's gutter
   *  at its end, and the list as wide after the move. Returns the gutter read. */
  const moved = ({ panel, first }: Read, on: string) => {
    expect(first, `${on}: read before the move`).toBeDefined()
    expect(first!.panel.left, `${on}: grown right before the move`).toBeCloseTo(first!.field.left, 1)
    for (const row of first!.rows) expect(row.whole, `${on}: before the move, a row is not cut`).toBeLessThanOrEqual(row.drawn)
    expect(first!.margin.right, `${on}: the gutter at its end before the move`).toBe(GUTTER)
    expect(panel.width, `${on}: as wide after the move`).toBeCloseTo(first!.panel.width, 1)
    return first!.margin.right
  }
  /** The case moved into the gutter: its list, grown right, would have ended inside the gutter, and it grows leftward from its
   *  field instead, its rows whole. Where the move missed the gutter, the first two checks after moved() fail. */
  const intoTheGutter = (r: Read, on: string) => {
    const { field, panel, visible, margin, rows } = r
    const gutter = moved(r, `${on}, into the gutter`)
    expect(field.left + panel.width, `${on}: growing right would end inside the gutter`).toBeGreaterThan(visible - gutter)
    expect(field.left + panel.width, `${on}: and inside the window`).toBeLessThanOrEqual(visible)
    expect(field.right - panel.width, `${on}: and growing left would keep the gutter`).toBeGreaterThanOrEqual(gutter)
    expect(panel.right, `${on}: it grows leftward`).toBeCloseTo(field.right, 1)
    expect(margin.left, `${on}: the gutter at its start`).toBe(GUTTER)
    for (const row of rows) expect(row.whole, `${on}: a row is not cut`).toBeLessThanOrEqual(row.drawn)
  }
  /** The same list moved to end short of the gutter: it grows right from its field, as a list with room does. */
  const shortOfTheGutter = (r: Read, on: string) => {
    const { field, panel, visible, margin, rows } = r
    const gutter = moved(r, `${on}, short of the gutter`)
    expect(field.left + panel.width + gutter, `${on}: growing right keeps the gutter`).toBeLessThanOrEqual(visible)
    expect(panel.left, `${on}: it grows right`).toBeCloseTo(field.left, 1)
    expect(margin.right, `${on}: the gutter at its end`).toBe(GUTTER)
    for (const row of rows) expect(row.whole, `${on}: a row is not cut`).toBeLessThanOrEqual(row.drawn)
  }

  it('grows leftward, its rows whole, where growing right would end inside the gutter', () => {
    for (const [on, cases] of Object.entries(pages())) {
      intoTheGutter(cases['into the gutter']!, on)
      shortOfTheGutter(cases['short of the gutter']!, on)
    }
  })

  it('grows leftward where growing right would end inside the gutter, at a viewport width and in a font the test sets', () => {
    const own = read['into the gutter']!
    for (const [seed, { width, font }] of Object.entries(SEEDS)) {
      const cases = seeded[seed]!
      expect(Object.keys(cases), seed).toEqual(MOVED)
      const r = cases['into the gutter']!
      // the seed took: the viewport is the width set, or the field's text is in the font set
      if (width) expect(r.viewport, `${seed}: the viewport set`).toBe(width)
      else expect(r.viewport, `${seed}: the window's own viewport, not a width set for a page before it`).toBe(own.viewport)
      if (font) expect(r.font, `${seed}: the font set`).toBe(font)
      intoTheGutter(r, seed)
      shortOfTheGutter(cases['short of the gutter']!, seed)
    }
  })

  it('draws the list of a seed that sets a font another width than the page\'s own font gives, where the two fonts differ', (ctx) => {
    const same = Object.entries(fontWidths.set).filter(([, w]) => Math.abs(w - fontWidths.own) <= 1).map(([f]) => f)
    if (same.length) ctx.skip(`precondition unmet: ${same.join(', ')} measures as the page's own font on this machine (${fontWidths.own.toFixed(2)} px)`)
    const own = read['into the gutter']!
    for (const [seed, { font }] of Object.entries(SEEDS)) {
      if (!font) continue
      const r = seeded[seed]!['into the gutter']!
      expect(Math.abs(r.panel.width - own.panel.width), `${seed}: a list of another width than the page's own font gives`).toBeGreaterThan(1)
    }
  })

  it('grows leftward from a field against the right edge, its rows whole', () => {
    const { field, panel, viewport, rows } = read['against the right edge']!
    expect(panel.width).toBeGreaterThan(field.width + 50)
    expect(panel.right).toBeCloseTo(field.right, 1)
    expect(panel.left).toBeGreaterThanOrEqual(0)
    expect(panel.right).toBeLessThanOrEqual(viewport)
    for (const row of rows) expect(row.whole, 'a row is not cut').toBeLessThanOrEqual(row.drawn)
  })

  // The closed field
  const LONG = `${CLOSED[2]!.label}: ${CLOSED[2]!.subtitle}`

  it('draws a long chosen option, its subtitle included, on one line at the field’s height, ending in an ellipsis', () => {
    const { field } = closed
    expect(field.text, 'the chosen row’s text, cloned').toBe(LONG)
    expect(field.height, 'the height of a field whose text fits').toBeCloseTo(read.fits!.field.bottom - read.fits!.field.top, 1)
    expect(field.whole, 'the text is longer than the field').toBeGreaterThan(field.drawn)
    expect(field.overflow).toBe('ellipsis')
  })

  it('is one stop in the Tab order, the select’s own', () => {
    expect(closed.tabs, 'Tab, Tab, Shift+Tab, Shift+Tab from the button before it').toEqual(['closed', 'after', 'closed', 'before'])
  })

  it('opens from the keyboard and chooses a row, the closed field following the choice', () => {
    const k = closed.keys as Record<string, { open: boolean; value: string; text: string | null; focused: boolean }>
    expect(k.space!.open, 'Space opens the list').toBe(true)
    expect([k.escape!.open, k.escape!.focused], 'Escape closes it, the focus back on the field').toEqual([false, true])
    expect(k.enter!.open, 'Enter opens the list').toBe(true)
    expect(k.chosen, 'ArrowUp and Enter choose the row above').toEqual({ open: false, value: '1', text: CLOSED[1]!.label, focused: true })
  })

  it('keeps the select’s role and value, its button out of the accessibility tree', () => {
    const { select, button } = closed.ax
    expect(select?.role?.value).toBe('combobox')
    expect(select?.value?.value).toBe(LONG)
    expect(button?.ignored, 'the button is not a second control').toBe(true)
  })
})
