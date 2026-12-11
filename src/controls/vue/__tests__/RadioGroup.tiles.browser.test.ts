// @vitest-environment node
// RadioGroup's tiles look, mounted live in a browser: what the accessibility tree says of the group and of each tile, the keys
// that move the choice and the focus, a click, and the drawn tile (title over line, the mark in the corner, the chosen one in the
// selection colour, the ring on the focused one). jsdom lays nothing out and runs no browser focus, so this bundles a small app
// that mounts the group with Vite, opens it in a headless Chrome over the DevTools protocol and reads the page there. With no
// Chrome the test fails: a tile it did not read is not a pass.
import vue from '@vitejs/plugin-vue'
import { spawn } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build, type Rollup } from 'vite'
import { beforeAll, describe, expect, it } from 'vitest'

const CSS = readFileSync(fileURLToPath(new URL('../../../styles/ui-kit.css', import.meta.url)), 'utf8')
const GROUP = fileURLToPath(new URL('../RadioGroup.vue', import.meta.url)).replaceAll('\\', '/')
/** The prefix of the Chrome profile folder each run makes in the system's temp folder. */
const PROFILE_PREFIX = 'kit-radio-tiles-'
const CHROME = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find((p) => p && existsSync(p))

/** The tiles: two unit systems as a consumer draws them, and a third whose title is long enough to wrap beside the mark. */
const OPTIONS = [
  { value: 'si', label: 'SI', line: 'kN, m' },
  { value: 'us', label: 'US', line: 'kip, ft' },
  { value: 'mm', label: 'SI in millimetres', line: 'N, mm' },
]
/** The app: a button before the group and one after it, the group named by a label it points at, as a consumer's form names it. */
const ENTRY = `
import { createApp, h, ref } from 'vue'
import RadioGroup from '${GROUP}'
const value = ref('si')
createApp({
  render: () => h('div', { style: 'width: 520px; padding: 20px' }, [
    h('button', { id: 'before' }, 'before'),
    h('span', { id: 'units' }, 'Units'),
    h(RadioGroup, {
      variant: 'tiles', options: ${JSON.stringify(OPTIONS)}, modelValue: value.value, 'aria-labelledby': 'units',
      'onUpdate:modelValue': (v) => { value.value = v },
    }),
    h('button', { id: 'after' }, 'after'),
  ]),
}).mount('#app')
`

/** The app bundled into one script and one stylesheet. */
async function bundle(): Promise<{ js: string; css: string }> {
  const out = (await build({
    configFile: false,
    logLevel: 'silent',
    plugins: [vue(), { name: 'entry', resolveId: (id) => (id === 'tiles-entry' ? '\0tiles-entry' : null), load: (id) => (id === '\0tiles-entry' ? ENTRY : null) }],
    define: { 'process.env.NODE_ENV': '"production"' },
    build: { write: false, minify: false, cssCodeSplit: false, rollupOptions: { input: 'tiles-entry', output: { format: 'iife' } } },
  })) as Rollup.RollupOutput | Rollup.RollupOutput[]
  const files = (Array.isArray(out) ? out : [out]).flatMap((o) => o.output)
  const js = files.filter((f) => f.type === 'chunk').map((f) => (f as Rollup.OutputChunk).code).join('\n')
  const css = files.filter((f) => f.type === 'asset' && f.fileName.endsWith('.css')).map((f) => String((f as Rollup.OutputAsset).source)).join('\n')
  if (!js) throw new Error('the bundle has no script')
  if (!css.includes('aether-radiogroup--tiles')) throw new Error("the bundle has no tiles style: RadioGroup's scoped style did not reach it")
  return { js, css }
}

type Ax = { role?: { value: string }; name?: { value: string }; properties?: { name: string; value: { value: unknown } }[] } | undefined
type Box = { left: number; right: number; top: number; bottom: number; width: number }
type Tile = { value: string; checked: string | null; text: string; button: Box; title: Box; line: Box; mark: Box; titleSize: number; lineSize: number; border: string; titleColor: string; markFill: string; outline: string }
/** What the page answers after each step. */
type Read = {
  ax: { group: Ax; tiles: Ax[] }
  selected: string
  steps: { step: string; checked: string | null; focused: string | null }[]
  tiles: Tile[]
  focusRing: Tile[]
}

const tileState = `[...document.querySelectorAll('[role="radio"]')].map((b) => {
  const box = (e) => { const r = e.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width } }
  const t = b.querySelector('.aether-radiogroup__title'), l = b.querySelector('.aether-radiogroup__line'), m = b.querySelector('.aether-radiogroup__mark')
  return {
    value: b.dataset.rv, checked: b.getAttribute('aria-checked'), text: b.textContent,
    button: box(b), title: box(t), line: box(l), mark: box(m),
    titleSize: parseFloat(getComputedStyle(t).fontSize), lineSize: parseFloat(getComputedStyle(l).fontSize),
    border: getComputedStyle(b).borderTopColor, titleColor: getComputedStyle(t).color, markFill: getComputedStyle(m).backgroundColor,
    outline: ((s) => (s.outlineStyle === 'none' ? 'none' : s.outlineStyle + ' ' + s.outlineWidth))(getComputedStyle(b)),
  }
})`

/** Opens the app in a headless Chrome, drives it by keys and a click, and returns what it read. */
async function drive(app: { js: string; css: string }): Promise<Read> {
  if (!CHROME) throw new Error('no Chrome found; set CHROME to its path')
  const html = `<!doctype html><html><head><style>${CSS}</style><style>${app.css}</style></head><body><div id="app"></div></body></html>`
  removeLeftProfiles()
  const profile = mkdtempSync(join(tmpdir(), PROFILE_PREFIX))
  const proc = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--window-size=800,600', 'about:blank'], { stdio: 'ignore' })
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
    type Reply = { result?: { value?: unknown }; exceptionDetails?: unknown; nodeId?: number; root?: { nodeId: number }; nodes?: Ax[] } | undefined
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
    const evaluate = async (expression: string) => {
      const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
      if (r?.exceptionDetails) throw new Error(`the page threw: ${JSON.stringify(r.exceptionDetails).slice(0, 300)}`)
      return r?.result?.value
    }
    const frames = 'new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(true))))'
    const KEYS: Record<string, [string, number]> = { Tab: ['Tab', 9], ArrowRight: ['ArrowRight', 39], ArrowLeft: ['ArrowLeft', 37], ArrowDown: ['ArrowDown', 40], Home: ['Home', 36], End: ['End', 35] }
    const key = async (name: string) => {
      const [code, keyCode] = KEYS[name]!
      await send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: name, code, windowsVirtualKeyCode: keyCode })
      await send('Input.dispatchKeyEvent', { type: 'keyUp', key: name, code, windowsVirtualKeyCode: keyCode })
      await evaluate(frames)
    }
    await evaluate(`document.open(); document.write(${JSON.stringify(html)}); document.close(); true`)
    // the script after the page is written, so #app is there when it mounts
    await evaluate(`(() => { const s = document.createElement('script'); s.textContent = ${JSON.stringify(app.js)}; document.body.appendChild(s); return document.fonts.ready.then(() => true) })()`)
    await evaluate(frames)
    if (!(await evaluate(`document.querySelectorAll('[role="radio"]').length === ${OPTIONS.length}`))) throw new Error('the group did not mount')

    const doc = await send('DOM.getDocument', { depth: 0 })
    const ax = async (selector: string): Promise<Ax> => {
      const found = await send('DOM.querySelector', { nodeId: doc!.root!.nodeId, selector })
      if (!found?.nodeId) return undefined
      return (await send('Accessibility.getPartialAXTree', { nodeId: found.nodeId, fetchRelatives: false }))?.nodes?.[0]
    }
    const axRead = { group: await ax('[role="radiogroup"]'), tiles: await Promise.all(OPTIONS.map((o) => ax(`[data-rv="${o.value}"]`))) }
    const tiles = (await evaluate(tileState)) as Tile[]

    const steps: Read['steps'] = []
    const state = (step: string) =>
      evaluate(`({ checked: document.querySelector('[aria-checked="true"]')?.dataset.rv ?? null, focused: document.activeElement?.dataset?.rv ?? document.activeElement?.id ?? null })`).then((s) =>
        steps.push({ step, ...(s as { checked: string | null; focused: string | null }) }),
      )
    await evaluate(`document.getElementById('before').focus()`)
    for (const k of ['Tab', 'ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowLeft', 'Home', 'End', 'ArrowDown']) {
      await key(k)
      await state(k)
    }
    // the ring is read while the keyboard holds the focus on a tile
    const focusRing = (await evaluate(tileState)) as Tile[]
    await key('Tab')
    await state('Tab out')
    // a click on the second tile, at its middle
    const us = tiles.find((t) => t.value === 'us')!.button
    for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x: (us.left + us.right) / 2, y: (us.top + us.bottom) / 2, button: 'left', clickCount: 1 })
    await evaluate(frames)
    await state('click on us')
    const selected = (await evaluate(`getComputedStyle(document.documentElement).getPropertyValue('--aether-selected').trim()`)) as string
    const selectedRgb = (await evaluate(`(() => { const e = document.createElement('i'); e.style.color = ${JSON.stringify(selected)}; document.body.appendChild(e); const c = getComputedStyle(e).color; e.remove(); return c })()`)) as string

    ws.send(JSON.stringify({ id: ++id, method: 'Browser.close' }))
    return { ax: axRead, selected: selectedRgb, steps, tiles, focusRing }
  } finally {
    // Chrome holds its profile folder until it has exited, which on a loaded machine takes seconds.
    const exited = new Promise((r) => (proc.exitCode !== null ? r(null) : proc.once('exit', r)))
    await Promise.race([exited, new Promise((r) => setTimeout(r, 10_000))])
    proc.kill()
    await removeWhenFree(profile)
  }
}

/** The DevTools port this run's Chrome took. Asked for port 0, Chrome picks a free one and writes it on the first line of
 *  DevToolsActivePort in its profile folder. A port chosen at random here could be one another browser test's Chrome
 *  already held, running at the same time: this run then drove that test's page, and the two broke each other. */
function devToolsPort(profile: string): string {
  return readFileSync(join(profile, 'DevToolsActivePort'), 'utf8').split('\n')[0]!.trim()
}

/** Removes a folder, trying again while another process still holds a file in it, for 20 seconds at most; then names it and
 *  leaves it for the next run (removeLeftProfiles). On Windows rmSync throws EPERM at once for a file another process holds. */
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

/** Removes the profiles an earlier run of this test left, by their prefix, once they are an hour old, so a run going at the
 *  same time keeps its own. */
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

const prop = (node: Ax, name: string) => node?.properties?.find((p) => p.name === name)?.value.value

describe("RadioGroup's tiles look, mounted in a browser", () => {
  let read: Read
  beforeAll(async () => {
    read = await drive(await bundle())
  }, 90_000)

  it('draws every tile, and reads the selection colour from the stylesheet', () => {
    expect(read.tiles.map((t) => t.value)).toEqual(OPTIONS.map((o) => o.value))
    expect(read.selected).toMatch(/^rgb\(/)
  })

  it('is a radiogroup named by the label it points at, and each tile a radio named by its title and its line', () => {
    expect(read.ax.group?.role?.value).toBe('radiogroup')
    expect(read.ax.group?.name?.value).toBe('Units')
    expect(read.ax.tiles.map((t) => t?.role?.value)).toEqual(OPTIONS.map(() => 'radio'))
    expect(read.ax.tiles.map((t) => t?.name?.value)).toEqual(OPTIONS.map((o) => `${o.label} ${o.line}`))
    expect(read.ax.tiles.map((t) => prop(t, 'checked'))).toEqual(['true', 'false', 'false'])
  })

  it('reads as words with a space between the title and the line, the mark adding none', () => {
    expect(read.tiles.map((t) => t.text)).toEqual(OPTIONS.map((o) => `${o.label} ${o.line}`))
  })

  it('is one stop in the tab order, on the chosen tile, and the arrows, Home and End move the choice and the focus together', () => {
    expect(read.steps).toEqual([
      { step: 'Tab', checked: 'si', focused: 'si' },
      { step: 'ArrowRight', checked: 'us', focused: 'us' },
      { step: 'ArrowRight', checked: 'mm', focused: 'mm' },
      { step: 'ArrowRight', checked: 'si', focused: 'si' },
      { step: 'ArrowLeft', checked: 'mm', focused: 'mm' },
      { step: 'Home', checked: 'si', focused: 'si' },
      { step: 'End', checked: 'mm', focused: 'mm' },
      { step: 'ArrowDown', checked: 'si', focused: 'si' },
      { step: 'Tab out', checked: 'si', focused: 'after' },
      { step: 'click on us', checked: 'us', focused: 'us' },
    ])
  })

  it('draws the tiles in one row of equal columns, the title over the line and larger, the mark in the top end corner clear of the title', () => {
    const [first] = read.tiles
    for (const t of read.tiles) {
      expect(t.button.top, t.value).toBeCloseTo(first!.button.top, 1)
      expect(t.button.width, t.value).toBeCloseTo(first!.button.width, 1)
      expect(t.title.bottom, t.value).toBeLessThanOrEqual(t.line.top + 0.5)
      expect(t.title.left, t.value).toBeCloseTo(t.line.left, 1)
      expect(t.titleSize, t.value).toBeGreaterThan(t.lineSize)
      expect(t.mark.top - t.button.top, t.value).toBeGreaterThanOrEqual(9)
      expect(t.mark.top - t.button.top, t.value).toBeLessThanOrEqual(12)
      expect(t.button.right - t.mark.right, t.value).toBeGreaterThanOrEqual(9)
      expect(t.button.right - t.mark.right, t.value).toBeLessThanOrEqual(12)
      expect(t.title.right, t.value).toBeLessThanOrEqual(t.mark.left)
    }
    // the long title wraps beside the mark rather than running under it
    const long = read.tiles.find((t) => t.value === 'mm')!
    expect(long.title.bottom - long.title.top).toBeGreaterThan(long.titleSize * 1.5)
  })

  it('draws the chosen tile in the selection colour, its border, its title and its filled mark, and the others in none of it', () => {
    for (const t of read.tiles) {
      const on = t.checked === 'true'
      expect(t.border === read.selected, `${t.value} border`).toBe(on)
      expect(t.titleColor === read.selected, `${t.value} title`).toBe(on)
      expect(t.markFill === read.selected, `${t.value} mark`).toBe(on)
    }
  })

  it('rings the tile the keyboard focused, and no other', () => {
    expect(read.focusRing.map((t) => [t.value, t.outline])).toEqual([
      ['si', 'solid 2px'],
      ['us', 'none'],
      ['mm', 'none'],
    ])
  })
})
