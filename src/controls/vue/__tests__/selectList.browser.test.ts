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

const CSS = readFileSync(fileURLToPath(new URL('../../../styles/ui-kit.css', import.meta.url)), 'utf8')
/** The prefix of the Chrome profile folder each run makes in the system's temp folder. */
const PROFILE_PREFIX = 'kit-select-width-'
const CHROME = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find((p) => p && existsSync(p))

/** Words repeated `n` times: an option whose drawn width grows with n. */
const words = (n: number) => Array.from({ length: n }, () => 'Long model name').join(' ')
/** Each case: where its field sits, how wide it is, and its options. The field is 200 px, or 150 px against the right edge. */
const CASES: Record<string, { place: string; options: string[] }> = {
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
  // its list, about 346 px in Chrome 158, would end about 8 px short of the window's 784 px edge, inside the gutter
  'into the gutter': { place: 'top: 140px; left: 430px; width: 150px', options: ['One', words(3)] },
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

/** The page of every case; with `scrollbar`, a page taller than the window, so the window draws a vertical scrollbar. */
async function page(scrollbar = false): Promise<string> {
  const rows: string[] = []
  let style = ''
  let top = 20
  for (const [name, c] of Object.entries(CASES)) {
    const options = c.options.map((label, i) => ({ value: String(i), label }))
    const html = await renderToString(createSSRApp({ render: () => h(Select, { modelValue: '0', options }) }))
    style ||= scopedStyle(html)
    rows.push(`<div style="position: absolute; top: ${top}px; ${c.place}" data-case="${name}">${html}</div>`)
    top += 120
  }
  const tall = scrollbar ? '<div style="height: 3000px"></div>' : ''
  return `<!doctype html><html><head><style>${CSS}</style><style>${style}</style></head><body style="margin: 0">${rows.join('')}${tall}</body></html>`
}

type Box = { left: number; right: number; top: number; bottom: number; width: number }
/** `viewport` is the window's width, a scrollbar included; `visible` is the width a page draws in, without one. */
type Read = { field: Box; panel: Box; viewport: number; visible: number; rows: { whole: number; drawn: number; overflow: string }[] }

/** Opens each case's list in a headless Chrome, one at a time, and returns its field, its panel and its rows. */
async function widths(html: string): Promise<{ supported: boolean; read: Record<string, Read> }> {
  if (!CHROME) throw new Error('no Chrome found; set CHROME to its path')
  const port = 9300 + Math.floor(Math.random() * 600)
  removeLeftProfiles()
  const profile = mkdtempSync(join(tmpdir(), PROFILE_PREFIX))
  const proc = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--no-first-run', '--window-size=800,800', 'about:blank'], { stdio: 'ignore' })
  try {
    let target: { webSocketDebuggerUrl: string } | undefined
    for (let i = 0; i < 100 && !target; i++) {
      try {
        target = ((await (await fetch(`http://127.0.0.1:${port}/json`)).json()) as { type: string; webSocketDebuggerUrl: string }[]).find((t) => t.type === 'page')
      } catch {
        // not listening yet
      }
      if (!target) await new Promise((r) => setTimeout(r, 100))
    }
    if (!target) throw new Error('Chrome opened no page')
    const ws = new WebSocket(target.webSocketDebuggerUrl)
    await new Promise((resolve, reject) => ((ws.onopen = resolve), (ws.onerror = reject)))
    let id = 0
    const pending = new Map<number, (v: { result?: { value?: unknown }; exceptionDetails?: unknown } | undefined) => void>()
    ws.onmessage = (ev) => {
      const m = JSON.parse(String(ev.data))
      pending.get(m.id)?.(m.result)
      pending.delete(m.id)
    }
    const send = (method: string, params: object) =>
      new Promise<{ result?: { value?: unknown }; exceptionDetails?: unknown } | undefined>((resolve) => {
        pending.set(++id, resolve)
        ws.send(JSON.stringify({ id, method, params }))
      })
    // userGesture: showPicker() opens a list only from a user's action, and this marks the call as one
    const evaluate = async (expression: string, userGesture = false) => {
      const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture })
      if (r?.exceptionDetails) throw new Error(`the page threw: ${JSON.stringify(r.exceptionDetails).slice(0, 300)}`)
      return r?.result?.value
    }
    const frames = 'new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(true))))'
    await evaluate(`document.open(); document.write(${JSON.stringify(html)}); document.close(); document.fonts.ready.then(() => true)`)
    const supported = (await evaluate(`CSS.supports('appearance', 'base-select')`)) as boolean
    const read: Record<string, Read> = {}
    for (const name of Object.keys(CASES)) {
      const select = `document.querySelector('[data-case="${name}"] select')`
      await evaluate(`${select}.showPicker(); ${frames}`, true)
      if (!(await evaluate(`${select}.matches(':open')`))) throw new Error(`the list of "${name}" did not open`)
      read[name] = (await evaluate(`(() => {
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
          rows: rows.map((o) => ({ whole: o.scrollWidth, drawn: o.clientWidth, overflow: getComputedStyle(o).textOverflow })),
        }
      })()`)) as Read
      await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 })
      await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 })
      await evaluate(frames)
      if (await evaluate(`${select}.matches(':open')`)) throw new Error(`the list of "${name}" did not close`)
    }
    ws.send(JSON.stringify({ id: ++id, method: 'Browser.close' }))
    return { supported, read }
  } finally {
    // Chrome holds its profile folder until it has exited, which on a loaded machine takes seconds.
    const exited = new Promise((r) => (proc.exitCode !== null ? r(null) : proc.once('exit', r)))
    await Promise.race([exited, new Promise((r) => setTimeout(r, 10_000))])
    proc.kill()
    await removeWhenFree(profile)
  }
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

describe('the width of a Select’s open panel, drawn', () => {
  let supported: boolean
  /** Every case on a page with no scrollbar, and on one taller than the window, with a vertical scrollbar. */
  let read: Record<string, Read>
  let scrolled: Record<string, Read>
  const pages = () => ({ 'no scrollbar': read, 'a scrollbar': scrolled })
  const GUTTER = 16
  beforeAll(async () => {
    ;({ supported, read } = await widths(await page()))
    ;({ read: scrolled } = await widths(await page(true)))
  }, 90_000)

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
        const { field, panel, visible, rows } = cases[name]!
        expect(panel.left, `${name}, ${on}`).toBeCloseTo(field.left, 1)
        expect(panel.right, `${name}, ${on}`).toBeCloseTo(visible - GUTTER, 1)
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
        const { field, panel, visible, rows } = cases[name]!
        expect(panel.left, `${name}, ${on}`).toBeCloseTo(field.left, 1)
        expect(panel.right, `${name}, ${on}`).toBeCloseTo(visible - GUTTER, 1)
        expect(gap(cases[name]!, name), `${name}, ${on}: 4 px ${SIDES[name]} its field`).toBeCloseTo(4, 1)
        expect(rows[1]!.whole, `${name}, ${on}`).toBeGreaterThan(rows[1]!.drawn)
        expect(rows[1]!.overflow, `${name}, ${on}`).toBe('ellipsis')
      }
  })

  it('opens leftward against a field right of the middle, with no room on either side', () => {
    for (const [on, cases] of Object.entries(pages()))
      for (const name of ['right of the middle', 'right of the middle, high'] as const) {
        const { field, panel, rows } = cases[name]!
        expect(panel.right, `${name}, ${on}`).toBeCloseTo(field.right, 1)
        expect(panel.left, `${name}, ${on}`).toBeCloseTo(GUTTER, 1)
        expect(gap(cases[name]!, name), `${name}, ${on}: 4 px ${SIDES[name]} its field`).toBeCloseTo(4, 1)
        expect(rows[1]!.whole, `${name}, ${on}`).toBeGreaterThan(rows[1]!.drawn)
        expect(rows[1]!.overflow, `${name}, ${on}`).toBe('ellipsis')
      }
  })

  it('grows leftward, its rows whole, where growing right would end inside the gutter', () => {
    // on the page with no scrollbar only: the one with a scrollbar is 10 px narrower, and one place cannot land in both gutters
    const { field, panel, visible, rows } = read['into the gutter']!
    expect(field.left + panel.width, 'growing right would end inside the gutter').toBeGreaterThan(visible - GUTTER)
    expect(field.left + panel.width, 'and inside the window').toBeLessThanOrEqual(visible)
    expect(panel.right).toBeCloseTo(field.right, 1)
    for (const row of rows) expect(row.whole, 'a row is not cut').toBeLessThanOrEqual(row.drawn)
  })

  it('grows leftward from a field against the right edge, its rows whole', () => {
    const { field, panel, viewport, rows } = read['against the right edge']!
    expect(panel.width).toBeGreaterThan(field.width + 50)
    expect(panel.right).toBeCloseTo(field.right, 1)
    expect(panel.left).toBeGreaterThanOrEqual(0)
    expect(panel.right).toBeLessThanOrEqual(viewport)
    for (const row of rows) expect(row.whole, 'a row is not cut').toBeLessThanOrEqual(row.drawn)
  })
})
