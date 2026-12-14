// @vitest-environment node
// The drawn height of a Button and of the parts that stand beside one in a toolbar (Menu's trigger, a joined RadioGroup's strip),
// read in a browser, each inside the page's font, a larger one and a smaller one in other families. jsdom lays nothing out, so this
// renders the parts with Vue's server renderer and reads their boxes in a headless Chrome over the DevTools protocol. With no Chrome
// the test fails: a height it did not read is not a pass.
import { spawn } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { beforeAll, describe, expect, it } from 'vitest'
import { createSSRApp, h, type VNode } from 'vue'
import { compileStyle, parse } from 'vue/compiler-sfc'
import { renderToString } from 'vue/server-renderer'
import Button from '../Button.vue'
import Icon from '../Icon.vue'
import Menu from '../Menu.vue'
import RadioGroup from '../RadioGroup.vue'
import { kitSheet } from '../../../__tests__/kitSheet'

const CSS = kitSheet()
/** The prefix of the Chrome profile folder each run makes in the system's temp folder. */
const PROFILE_PREFIX = 'kit-button-height-'
const CHROME = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find((p) => p && existsSync(p))

const ICON = () => h('svg', { viewBox: '0 0 16 16' }, [h('path', { d: 'M2 8h12' })])
/** Each part, what it draws and the element whose height is read. */
const PARTS: Record<string, { draw: () => VNode; read: string; file?: string }> = {
  labelled: { draw: () => h(Button, { label: 'Fit' }), read: 'button' },
  'icon-only': { draw: () => h(Button, { label: 'Undo', labelHidden: true }, { icon: ICON }), read: 'button' },
  count: { draw: () => h(Button, { label: 'warnings', count: 3, tone: 'warning' }), read: 'button' },
  'icon and label': { draw: () => h(Button, { label: 'Share' }, { icon: ICON }), read: 'button' },
  'kit Icon and label': { draw: () => h(Button, { label: 'Share' }, { icon: () => h(Icon, { path: 'M3 12h18' }) }), read: 'button', file: '../Icon.vue' },
  'kit Icon sized 16 and label': { draw: () => h(Button, { label: 'Share' }, { icon: () => h(Icon, { path: 'M3 12h18', size: 16 }) }), read: 'button', file: '../Icon.vue' },
  'Menu trigger': { draw: () => h(Menu, { items: [{ id: 'save', label: 'Save' }], label: 'File' }), read: '.aether-menu__trigger', file: '../Menu.vue' },
  'joined RadioGroup': {
    draw: () => h(RadioGroup, { variant: 'joined', options: [{ value: 'plan', label: 'Plan' }, { value: '3d', label: '3D' }], modelValue: 'plan', ariaLabel: 'View' }),
    read: '.aether-radiogroup--joined',
    file: '../RadioGroup.vue',
  },
}
const BUTTONS = ['labelled', 'icon-only', 'count', 'icon and label', 'kit Icon and label', 'kit Icon sized 16 and label']
/** The buttons that hold an icon. */
const ICONS = ['icon-only', 'icon and label', 'kit Icon and label', 'kit Icon sized 16 and label']
/** The fonts around the part: the page's own, a larger serif and a smaller monospace, each with its own line height. */
const FONTS = { page: '', larger: 'font: 20px/2 Georgia, serif', smaller: 'font: 9px/1 monospace' }

/** A part's own scoped style, compiled for the scope id its server-rendered markup carries. */
function scopedStyle(file: string, html: string): string {
  const id = /\bdata-v-[0-9a-f]+/.exec(html)?.[0]
  if (!id) throw new Error(`${file} rendered no scope id`)
  const path = fileURLToPath(new URL(file, import.meta.url))
  return parse(readFileSync(path, 'utf8'))
    .descriptor.styles.map((s) => compileStyle({ source: s.content, filename: path, id, scoped: s.scoped }).code)
    .join('\n')
}

async function page(): Promise<string> {
  const rows: string[] = []
  const styles = new Map<string, string>()
  for (const [font, style] of Object.entries(FONTS)) {
    for (const [kind, part] of Object.entries(PARTS)) {
      const html = await renderToString(createSSRApp({ render: part.draw }))
      if (part.file && !styles.has(part.file)) styles.set(part.file, scopedStyle(part.file, html))
      rows.push(`<div style="${style}" data-case="${kind} in the ${font} font" data-read="${part.read}">${html}</div>`)
    }
  }
  return `<!doctype html><html><head><style>${CSS}</style><style>${[...styles.values()].join('\n')}</style></head><body>${rows.join('')}</body></html>`
}

/** A counting button as drawn: the room between its count and its words, the gap its row sets, and its text. */
type Count = { between: number; gap: number; text: string }

/** Opens the page in a headless Chrome and returns each case's drawn height, and each counting button's count and words. */
async function heights(html: string): Promise<{ heights: Record<string, number>; counts: Record<string, Count>; icons: Record<string, number> }> {
  if (!CHROME) throw new Error('no Chrome found; set CHROME to its path')
  removeLeftProfiles()
  const profile = mkdtempSync(join(tmpdir(), PROFILE_PREFIX))
  const proc = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', 'about:blank'], { stdio: 'ignore' })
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
    const pending = new Map<number, (v: { result?: { value?: unknown }; exceptionDetails?: unknown }) => void>()
    ws.onmessage = (ev) => {
      const m = JSON.parse(String(ev.data))
      pending.get(m.id)?.(m.result)
      pending.delete(m.id)
    }
    const evaluate = (expression: string) =>
      new Promise<unknown>((resolve, reject) => {
        pending.set(++id, (r) => (r?.exceptionDetails ? reject(new Error('the page threw')) : resolve(r?.result?.value)))
        ws.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression, awaitPromise: true, returnByValue: true } }))
      })
    await evaluate(`document.open(); document.write(${JSON.stringify(html)}); document.close(); document.fonts.ready.then(() => true)`)
    const read = (await evaluate(
      `Object.fromEntries([...document.querySelectorAll('[data-case]')].map((d) => [d.dataset.case, d.querySelector(d.dataset.read).getBoundingClientRect().height]))`,
    )) as Record<string, number>
    const counts = (await evaluate(
      `Object.fromEntries([...document.querySelectorAll('[data-case^="count in "]')].map((d) => {
        const b = d.querySelector('button'), c = b.querySelector('.aether-button__count'), words = [...b.children].find((e) => e.textContent === 'warnings')
        return [d.dataset.case, { between: words.getBoundingClientRect().left - c.getBoundingClientRect().right, gap: parseFloat(getComputedStyle(b).columnGap), text: b.textContent }]
      }))`,
    )) as Record<string, Count>
    const icons = (await evaluate(
      `Object.fromEntries([...document.querySelectorAll('[data-case]')].flatMap((d) => { const i = d.querySelector('.aether-button__icon svg'); return i ? [[d.dataset.case, i.getBoundingClientRect().width]] : [] }))`,
    )) as Record<string, number>
    ws.send(JSON.stringify({ id: ++id, method: 'Browser.close' }))
    return { heights: read, counts, icons }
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

/** Removes a folder, trying again while another process still holds a file in it, for 20 seconds at
 *  most. rmSync's own maxRetries does not wait here: on Windows it throws EPERM at once for a file
 *  that another process holds open. On a loaded machine a file in the profile has stayed held past
 *  the 20 seconds after Chrome exited; the heights are read by then, so the folder is named and left,
 *  and the next run removes it (removeLeftProfiles). */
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

describe('the height of a Button, and of the parts beside one in a toolbar, drawn', () => {
  let read: Record<string, number>
  let counts: Record<string, Count>
  let icons: Record<string, number>
  const kit = Number(/--aether-button-height:\s*(\d+(?:\.\d+)?)px/.exec(CSS)?.[1])
  const cases = (kinds: string[]) => Object.entries(read).filter(([label]) => kinds.some((k) => label.startsWith(`${k} in the `)))
  beforeAll(async () => {
    ;({ heights: read, counts, icons } = await heights(await page()))
  }, 60_000)

  it("draws a counting button's count and words the row's gap apart, the space between them in its text drawing nothing", () => {
    expect(Object.keys(counts)).toHaveLength(Object.keys(FONTS).length)
    for (const [label, c] of Object.entries(counts)) {
      expect(c.gap, label).toBeGreaterThan(0)
      expect(c.between, label).toBeCloseTo(c.gap, 1)
      expect(c.text, label).toBe('3 warnings')
    }
  })

  it('draws every case', () => {
    expect(Object.keys(read)).toHaveLength(Object.keys(FONTS).length * Object.keys(PARTS).length)
    expect(kit, 'the token is read from the stylesheet').toBeGreaterThan(0)
  })

  it("draws a button's icon at the kit's icon size, the kit's own Icon included, in each font", () => {
    const size = Number(/--aether-icon-size:\s*(\d+(?:\.\d+)?)px/.exec(CSS)?.[1])
    expect(size, 'the token is read from the stylesheet').toBeGreaterThan(0)
    expect(Object.keys(icons)).toHaveLength(Object.keys(FONTS).length * ICONS.length)
    for (const [label, width] of Object.entries(icons)) expect(width, label).toBeCloseTo(size, 1)
  })

  it('is the kit height for a labelled, an icon-only and a counting button, and one with an icon and words, in the page font, a larger one and a smaller one', () => {
    expect(cases(BUTTONS)).toHaveLength(Object.keys(FONTS).length * BUTTONS.length)
    for (const [label, height] of cases(BUTTONS)) expect(height, label).toBeCloseTo(kit, 1)
  })

  it("is the kit height for Menu's trigger and a joined RadioGroup's strip, border included, in each font", () => {
    const kinds = ['Menu trigger', 'joined RadioGroup']
    expect(cases(kinds)).toHaveLength(Object.keys(FONTS).length * kinds.length)
    for (const [label, height] of cases(kinds)) expect(height, label).toBeCloseTo(kit, 1)
  })
})
