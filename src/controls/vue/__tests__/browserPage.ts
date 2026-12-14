// A small app mounted live in a headless Chrome, for the browser tests of the controls: jsdom lays nothing out and runs no
// browser focus, so a test that reads roles, keys, focus or a drawn box bundles its app with Vite, opens it in Chrome over
// the DevTools protocol and reads the page there. With no Chrome the test fails: a page it did not read is not a pass.
import vue from '@vitejs/plugin-vue'
import { spawn } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build, type Rollup } from 'vite'
import { kitSheet } from '../../../__tests__/kitSheet'

const CSS = kitSheet()
const CHROME = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find((p) => p && existsSync(p))

/** The path of a part beside this folder, as an import in an app's entry reads it. */
export const partPath = (file: string): string => fileURLToPath(new URL(`../${file}`, import.meta.url)).replaceAll('\\', '/')

/** The app's entry module bundled into one script and one stylesheet. `mustStyle` is a class the bundle's stylesheet must
 *  hold, so a part whose scoped style did not reach the bundle fails here rather than reading as unstyled. */
export async function bundle(entry: string, mustStyle: string): Promise<{ js: string; css: string }> {
  const out = (await build({
    configFile: false,
    logLevel: 'silent',
    plugins: [vue(), { name: 'entry', resolveId: (id) => (id === 'page-entry' ? '\0page-entry' : null), load: (id) => (id === '\0page-entry' ? entry : null) }],
    define: { 'process.env.NODE_ENV': '"production"' },
    build: { write: false, minify: false, cssCodeSplit: false, rollupOptions: { input: 'page-entry', output: { format: 'iife' } } },
  })) as Rollup.RollupOutput | Rollup.RollupOutput[]
  const files = (Array.isArray(out) ? out : [out]).flatMap((o) => o.output)
  const js = files.filter((f) => f.type === 'chunk').map((f) => (f as Rollup.OutputChunk).code).join('\n')
  const css = files.filter((f) => f.type === 'asset' && f.fileName.endsWith('.css')).map((f) => String((f as Rollup.OutputAsset).source)).join('\n')
  if (!js) throw new Error('the bundle has no script')
  if (!(css + CSS).includes(mustStyle)) throw new Error(`the bundle has no '${mustStyle}' style: the part's style did not reach it`)
  return { js, css }
}

export type Ax = { role?: { value: string }; name?: { value: string }; properties?: { name: string; value: { value: unknown } }[] } | undefined
/** A property of an accessibility node, such as `checked`, `pressed`, `selected` or `expanded`. */
export const axProp = (node: Ax, name: string): unknown => node?.properties?.find((p) => p.name === name)?.value.value

export interface Page {
  /** Evaluates an expression in the page, awaiting a promise, and returns its value. */
  evaluate(expression: string): Promise<unknown>
  /** Presses and releases a key, with modifiers by their DevTools bits (1 Alt, 2 Ctrl, 4 Meta, 8 Shift), then waits two frames. */
  key(name: string, modifiers?: number): Promise<void>
  /** A left click at a point of the page, then two frames. */
  click(x: number, y: number): Promise<void>
  /** A left click at the middle of the first element a selector finds. */
  clickOn(selector: string): Promise<void>
  /** A press and release of one mouse button at the middle of the first element a selector finds, with modifiers by
   *  their DevTools bits as `key` takes them, then two frames: a Ctrl click, a middle click, a right click. */
  pressOn(selector: string, button: 'left' | 'middle' | 'right', modifiers?: number): Promise<void>
  /** The addresses of the browser's other open tabs: those a link opened in a new tab. */
  tabs(): Promise<string[]>
  /** Closes every tab but this page's and brings this page to the front again, then two frames. */
  closeOtherTabs(): Promise<void>
  /** The accessibility node of the first element a selector finds. */
  ax(selector: string): Promise<Ax>
  /** The words a screen reader is given inside the first element a selector finds: the names of the text nodes of its
   *  accessibility subtree that are not ignored, in document order. Ask it of an element the tree keeps: one with
   *  `role="none"` is ignored, and Chrome answers an empty list for it. */
  axTexts(selector: string): Promise<string[]>
  /** Types words into what holds focus, a key pressed and released for each character, then two frames. */
  type(text: string): Promise<void>
  /** Turns the mouse wheel at a point by `deltaY` pixels, down when positive, then two frames. */
  wheel(x: number, y: number, deltaY: number): Promise<void>
  /** Moves the mouse to a point with no button held, then two frames: what puts a part under :hover. */
  hover(x: number, y: number): Promise<void>
  /** Presses the left button at one point, moves to another in `steps` moves with it held, releases it there, then two frames. */
  drag(from: [number, number], to: [number, number], steps?: number): Promise<void>
  /** Sets the page's viewport, as a window of that size would, then two frames: a resize event reaches the page. */
  viewport(width: number, height: number): Promise<void>
  /** Emulates a media feature, such as `prefers-reduced-motion: reduce`, then two frames. An empty value clears it. */
  media(name: string, value: string): Promise<void>
  /** Turns touch emulation on or off, then two frames. On, the page reads `(hover: none)` and `(pointer: coarse)`, as a phone.
   *  Off, Chrome answers from the machine's own input devices again and the launch's mouse (MOUSE) is gone: on a machine with
   *  none, the page reads `(hover: none)`. */
  touch(on: boolean): Promise<void>
}

const KEYS: Record<string, [string, number, string?]> = {
  Tab: ['Tab', 9], Enter: ['Enter', 13, String.fromCharCode(13)], ' ': ['Space', 32, ' '], Escape: ['Escape', 27],
  ArrowRight: ['ArrowRight', 39], ArrowLeft: ['ArrowLeft', 37], ArrowDown: ['ArrowDown', 40], ArrowUp: ['ArrowUp', 38], Home: ['Home', 36], End: ['End', 35],
}

/** The prefix of the Chrome profile folder each run makes in the system's temp folder. */
const PROFILE_PREFIX = 'kit-browser-page-'

/** A mouse, whatever the machine has. Chrome answers the hover and pointer media features from the input devices it finds,
 *  and a machine with none (a CI runner) reads `(hover: none)` and `(pointer: none)`, where every look the parts keep for a
 *  pointer that can hover stays off. These Blink settings give the page a fine pointer that hovers (hover 2, pointer 4) from
 *  its first frame. DevTools' emulated media takes no hover or pointer feature, so a launch flag is the one place to say it. */
const MOUSE = '--blink-settings=primaryHoverType=2,availableHoverTypes=2,primaryPointerType=4,availablePointerTypes=4'

/** Opens the app in a headless Chrome at a window size, hands the page to `use`, and closes Chrome whatever `use` does. */
export async function withPage<T>(app: { js: string; css: string }, use: (page: Page) => Promise<T>, size: { width: number; height: number } = { width: 900, height: 700 }): Promise<T> {
  if (!CHROME) throw new Error('no Chrome found; set CHROME to its path')
  const html = `<!doctype html><html><head><style>${CSS}</style><style>${app.css}</style></head><body><div id="app"></div></body></html>`
  removeLeftProfiles()
  const profile = mkdtempSync(join(tmpdir(), PROFILE_PREFIX))
  const proc = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', MOUSE, `--window-size=${size.width},${size.height}`, 'about:blank'], { stdio: 'ignore' })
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
    // two frames; or a second, because a page behind a tab a link opened in front draws no frames until it is in front again
    const frames = 'new Promise((r) => { requestAnimationFrame(() => requestAnimationFrame(() => r(true))); setTimeout(() => r(true), 1000) })'
    const click = async (x: number, y: number) => {
      for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 })
      await evaluate(frames)
    }
    // Chrome holds a window to 500 px or wider, so a phone's width is the page's viewport, emulated
    if (size.width < 500) await send('Emulation.setDeviceMetricsOverride', { width: size.width, height: size.height, deviceScaleFactor: 1, mobile: false })
    await evaluate(`document.open(); document.write(${JSON.stringify(html)}); document.close(); true`)
    // the script after the page is written, so #app is there when it mounts
    await evaluate(`(() => { const s = document.createElement('script'); s.textContent = ${JSON.stringify(app.js)}; document.body.appendChild(s); return document.fonts.ready.then(() => true) })()`)
    await evaluate(frames)
    // a hover a test sends reads as no hover at all where the mouse did not take, so that is said here, by its cause
    if ((await evaluate(`matchMedia('(hover: hover) and (pointer: fine)').matches`)) !== true) throw new Error(`Chrome gave the page no mouse: it reads no (hover: hover) and (pointer: fine) under ${MOUSE}`)
    const doc = await send('DOM.getDocument', { depth: 0 })
    const devTools = () => `http://127.0.0.1:${devToolsPort(profile)}`
    const ownId = (target as unknown as { id: string }).id
    const otherTabs = async () =>
      ((await (await fetch(`${devTools()}/json`)).json()) as { type: string; id: string; url: string }[]).filter((t) => t.type === 'page' && t.id !== ownId)
    let axQueue: Promise<Ax> = Promise.resolve(undefined)
    const page: Page = {
      evaluate,
      async key(name, modifiers = 0) {
        const [code, keyCode, text] = KEYS[name] ?? [name, 0]
        await send('Input.dispatchKeyEvent', { type: text ? 'keyDown' : 'rawKeyDown', key: name, code, windowsVirtualKeyCode: keyCode, modifiers, ...(text ? { text } : {}) })
        await send('Input.dispatchKeyEvent', { type: 'keyUp', key: name, code, windowsVirtualKeyCode: keyCode, modifiers })
        await evaluate(frames)
      },
      click,
      async clickOn(selector) {
        const r = (await evaluate(`(() => { const b = document.querySelector(${JSON.stringify(selector)})?.getBoundingClientRect(); return b ? [b.left + b.width / 2, b.top + b.height / 2] : null })()`)) as [number, number] | null
        if (!r) throw new Error(`nothing to click at ${selector}`)
        await click(r[0], r[1])
      },
      async pressOn(selector, button, modifiers = 0) {
        const r = (await evaluate(`(() => { const b = document.querySelector(${JSON.stringify(selector)})?.getBoundingClientRect(); return b ? [b.left + b.width / 2, b.top + b.height / 2] : null })()`)) as [number, number] | null
        if (!r) throw new Error(`nothing to press at ${selector}`)
        const buttons = { left: 1, right: 2, middle: 4 }[button]
        await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: r[0], y: r[1], button, buttons, clickCount: 1, modifiers })
        await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: r[0], y: r[1], button, buttons: 0, clickCount: 1, modifiers })
        await evaluate(frames)
      },
      async tabs() {
        return (await otherTabs()).map((t) => t.url)
      },
      async closeOtherTabs() {
        for (const t of await otherTabs()) await fetch(`${devTools()}/json/close/${t.id}`)
        await fetch(`${devTools()}/json/activate/${ownId}`)
        await evaluate(frames)
      },
      ax(selector) {
        // a fresh document node each time, as a part that re-renders leaves the first one's ids stale; one read at a time,
        // because asking for the document again voids the node ids a read still in flight holds
        const read = axQueue.then(async () => {
          const root = (await send('DOM.getDocument', { depth: 0 })) ?? doc
          const found = await send('DOM.querySelector', { nodeId: root!.root!.nodeId, selector })
          if (!found?.nodeId) return undefined
          return (await send('Accessibility.getPartialAXTree', { nodeId: found.nodeId, fetchRelatives: false }))?.nodes?.[0]
        })
        axQueue = read.catch(() => undefined)
        return read
      },
      axTexts(selector) {
        const read = axQueue.then(async () => {
          const root = (await send('DOM.getDocument', { depth: 0 })) ?? doc
          const found = await send('DOM.querySelector', { nodeId: root!.root!.nodeId, selector })
          if (!found?.nodeId) return []
          const nodes = ((await send('Accessibility.queryAXTree', { nodeId: found.nodeId, role: 'StaticText' }))?.nodes ?? []) as (Ax & { ignored?: boolean })[]
          return nodes.filter((n) => !n.ignored).map((n) => n?.name?.value ?? '')
        })
        axQueue = read.then(() => undefined, () => undefined)
        return read
      },
      async type(text) {
        for (const ch of text) {
          await send('Input.dispatchKeyEvent', { type: 'keyDown', key: ch, text: ch })
          await send('Input.dispatchKeyEvent', { type: 'keyUp', key: ch })
        }
        await evaluate(frames)
      },
      async wheel(x, y, deltaY) {
        await send('Input.dispatchMouseEvent', { type: 'mouseWheel', x, y, deltaX: 0, deltaY })
        await evaluate(frames)
      },
      async hover(x, y) {
        await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y, button: 'none', buttons: 0 })
        await evaluate(frames)
      },
      async drag([x0, y0], [x1, y1], steps = 8) {
        await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: x0, y: y0, button: 'left', buttons: 1, clickCount: 1 })
        for (let i = 1; i <= steps; i++) {
          const t = i / steps
          await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: x0 + (x1 - x0) * t, y: y0 + (y1 - y0) * t, button: 'left', buttons: 1 })
        }
        await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: x1, y: y1, button: 'left', buttons: 0, clickCount: 1 })
        await evaluate(frames)
      },
      async viewport(width, height) {
        await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false })
        await evaluate(frames)
      },
      async media(name, value) {
        await send('Emulation.setEmulatedMedia', { features: [{ name, value }] })
        await evaluate(frames)
      },
      async touch(on) {
        await send('Emulation.setTouchEmulationEnabled', { enabled: on, maxTouchPoints: on ? 5 : 1 })
        await evaluate(frames)
      },
    }
    const result = await use(page)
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

/** The DevTools port this run's Chrome took. Asked for port 0, Chrome picks a free one and writes it on the first line of
 *  DevToolsActivePort in its profile folder, so two browser tests running at once never drive each other's page. */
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

/** Removes the profiles an earlier run left, by their prefix, once they are an hour old, so a run going at the same time
 *  keeps its own. */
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
