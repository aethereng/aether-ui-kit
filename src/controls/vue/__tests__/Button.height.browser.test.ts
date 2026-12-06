// @vitest-environment node
// The drawn height of a Button, read in a browser: labelled, icon-only and with a count, each inside the page's font, a larger
// one and a smaller one in other families. jsdom lays nothing out, so this renders the part with Vue's server renderer and
// reads its box in a headless Chrome over the DevTools protocol. With no Chrome the test fails: a height it did not read is not a pass.
import { spawn } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import Button from '../Button.vue'

const CSS = readFileSync(fileURLToPath(new URL('../../../styles/ui-kit.css', import.meta.url)), 'utf8')
const CHROME = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find((p) => p && existsSync(p))

const ICON = () => h('svg', { viewBox: '0 0 16 16' }, [h('path', { d: 'M2 8h12' })])
const BUTTONS = {
  labelled: () => h(Button, { label: 'Fit' }),
  'icon-only': () => h(Button, { label: 'Undo', labelHidden: true }, { icon: ICON }),
  count: () => h(Button, { label: 'warnings', count: 3, tone: 'warning' }),
}
/** The fonts around the button: the page's own, a larger serif and a smaller monospace, each with its own line height. */
const FONTS = { page: '', larger: 'font: 20px/2 Georgia, serif', smaller: 'font: 9px/1 monospace' }

async function page(): Promise<string> {
  const rows: string[] = []
  for (const [font, style] of Object.entries(FONTS)) {
    for (const [kind, draw] of Object.entries(BUTTONS)) {
      rows.push(`<div style="${style}" data-case="${kind} in the ${font} font">${await renderToString(createSSRApp({ render: draw }))}</div>`)
    }
  }
  return `<!doctype html><html><head><style>${CSS}</style></head><body>${rows.join('')}</body></html>`
}

/** Opens the page in a headless Chrome and returns each case's drawn button height. */
async function heights(html: string): Promise<Record<string, number>> {
  if (!CHROME) throw new Error('no Chrome found; set CHROME to its path')
  const port = 9300 + Math.floor(Math.random() * 600)
  const profile = mkdtempSync(join(tmpdir(), 'kit-button-height-'))
  const proc = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--no-first-run', 'about:blank'], { stdio: 'ignore' })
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
      `Object.fromEntries([...document.querySelectorAll('[data-case]')].map((d) => [d.dataset.case, d.querySelector('button').getBoundingClientRect().height]))`,
    )) as Record<string, number>
    ws.send(JSON.stringify({ id: ++id, method: 'Browser.close' }))
    return read
  } finally {
    // Chrome holds its profile folder until it has exited, which on a loaded machine takes seconds.
    const exited = new Promise((r) => (proc.exitCode !== null ? r(null) : proc.once('exit', r)))
    await Promise.race([exited, new Promise((r) => setTimeout(r, 5000))])
    proc.kill()
    rmSync(profile, { recursive: true, force: true, maxRetries: 40, retryDelay: 250 })
  }
}

describe('the height of a Button, drawn', () => {
  it('is the kit height for a labelled, an icon-only and a counting button, in the page font, a larger one and a smaller one', async () => {
    const read = await heights(await page())
    expect(Object.keys(read), 'every case drawn').toHaveLength(Object.keys(FONTS).length * Object.keys(BUTTONS).length)
    const kit = Number(/--aether-button-height:\s*(\d+(?:\.\d+)?)px/.exec(CSS)?.[1])
    expect(kit, 'the token is read from the stylesheet').toBeGreaterThan(0)
    for (const [label, height] of Object.entries(read)) expect(height, label).toBeCloseTo(kit, 1)
  }, 30_000)
})
