#!/usr/bin/env node
/* Measure what sits off centre in its row, on every section of the gallery.
 *
 *     npm run dev                                   in one shell
 *     node scripts/measure-centres.mjs [url] [--theme paper|timber] [--width 1400] [--tol 1]
 *
 * It opens the gallery in a headless Chrome over the DevTools protocol (Node's own WebSocket; no
 * package), and for each row of controls in each section (a flex or grid row, a table row, a line of
 * inline boxes) it finds the row's lines and, for each item on a line, the vertical centre of its drawn
 * box and of its text against the line's centre. It prints every item more than `--tol` px off, and
 * how many lines it examined per section, so an empty list can be told from a run that saw nothing.
 *
 * THE DRAWN BOX. An item that paints (a background, a border, a shadow, an input, an svg) is its own
 * box; one that does not is the union of what it holds, so a stretched wrapper is read by its content.
 * A table cell is always read by its content, since a cell is as tall as its row.
 *
 * WHAT IT LABELS RATHER THAN DROPS. A row set on a shared baseline (`baseline`), an item whose text
 * runs to several lines (`multi`: a tile, a label above its field), and running text with inline boxes
 * in it (`text`). They are printed with the label, for a reader to judge.
 *
 * WHAT IT CANNOT SEE. A popover, menu or dialog that is closed when the page loads; anything inside an
 * svg; the text inside an input or a select, whose box it reads instead; a row of one item; any state
 * the page reaches only by a click. Chrome is found at CHROME, or at its usual install path.
 *
 * Exit 0 when it measured, 1 when it could not (no Chrome, no page). It is a measurement, not a gate. */
import { spawn } from 'node:child_process'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import process from 'node:process'

const argv = process.argv.slice(2)
const opt = (name, fallback) => {
  const i = argv.indexOf(`--${name}`)
  return i >= 0 ? argv[i + 1] : fallback
}
const url = argv.find((a, i) => !a.startsWith('--') && !argv[i - 1]?.startsWith('--')) ?? 'http://localhost:5173/'
const theme = opt('theme', 'paper')
const width = Number(opt('width', '1400'))
const tol = Number(opt('tol', '1'))

const CHROMES = [
  process.env.CHROME,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].filter(Boolean)
const chrome = CHROMES.find((p) => existsSync(p))
if (!chrome) {
  console.error('measure-centres: no Chrome found; set CHROME to its path')
  process.exit(1)
}

/* Runs in the page. Returns the items off by more than `tol` and the lines examined per section. */
function measure(tol) {
  const visible = (el) => {
    const cs = getComputedStyle(el)
    if (cs.display === 'none' || cs.visibility === 'hidden') return false
    if (cs.display === 'contents') return true
    const r = el.getBoundingClientRect()
    return r.width > 0 && r.height > 0
  }
  const alpha = (c) => {
    if (!c || c === 'transparent') return 0
    const m = c.match(/rgba?\(([^)]+)\)/)
    if (!m) return 1
    const p = m[1].split(/[ ,/]+/).filter(Boolean)
    return p.length >= 4 ? parseFloat(p[3]) : 1
  }
  const REPLACED = new Set(['INPUT', 'SELECT', 'TEXTAREA', 'IMG', 'CANVAS', 'VIDEO', 'svg'])
  const paints = (el) => {
    if (REPLACED.has(el.tagName)) return true
    const cs = getComputedStyle(el)
    if (alpha(cs.backgroundColor) > 0.02 || cs.backgroundImage !== 'none' || cs.boxShadow !== 'none') return true
    return ['Top', 'Right', 'Bottom', 'Left'].some(
      (s) => parseFloat(cs[`border${s}Width`]) > 0 && cs[`border${s}Style`] !== 'none' && alpha(cs[`border${s}Color`]) > 0.02,
    )
  }
  const union = (rs) => {
    rs = rs.filter((r) => r && r.height > 0 && r.width > 0)
    if (!rs.length) return null
    const top = Math.min(...rs.map((r) => r.top))
    const bottom = Math.max(...rs.map((r) => r.bottom))
    const left = Math.min(...rs.map((r) => r.left))
    const right = Math.max(...rs.map((r) => r.right))
    return { top, bottom, left, right, width: right - left, height: bottom - top }
  }
  const textRects = (node) => {
    const out = []
    const walk = (n) => {
      if (n.nodeType === 3) {
        if (!n.textContent.trim()) return
        const range = document.createRange()
        range.selectNodeContents(n)
        for (const r of range.getClientRects()) if (r.width > 0) out.push(r)
      } else if (n.nodeType === 1 && n.tagName !== 'svg' && visible(n)) {
        for (const c of n.childNodes) walk(c)
      }
    }
    walk(node)
    return out
  }
  const drawn = (n, inner = false) => {
    if (n.nodeType === 3) return union(textRects(n))
    if (!visible(n)) return null
    if (!inner && paints(n)) return n.getBoundingClientRect()
    const parts = []
    for (const c of n.childNodes) {
      if (c.nodeType === 3) parts.push(...textRects(c))
      else if (c.nodeType === 1) parts.push(drawn(c))
    }
    return union(parts)
  }
  const name = (n) => {
    if (n.nodeType === 3) return `"${n.textContent.trim().slice(0, 20)}"`
    const cls = [...n.classList].slice(0, 2).join('.')
    const t = (n.innerText || n.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 18)
    return `${n.tagName.toLowerCase()}${cls ? '.' + cls : ''}${t ? ` "${t}"` : ''}`
  }
  const path = (el, stop) => {
    const p = []
    for (let e = el; e && e !== stop && p.length < 3; e = e.parentElement) p.unshift(e.tagName.toLowerCase() + (e.classList[0] ? '.' + e.classList[0] : ''))
    return p.join(' > ')
  }
  const off = []
  const examined = {}
  for (const sec of document.querySelectorAll('section.g-sec')) {
    examined[sec.id] = 0
    const els = [sec, ...sec.querySelectorAll('*')].filter((e) => !e.closest('.g-panel, pre, svg'))
    for (const el of els) {
      if (!visible(el)) continue
      const cs = getComputedStyle(el)
      let kind = null
      if (/flex$/.test(cs.display) && cs.flexDirection.startsWith('row')) kind = 'flex'
      else if (/grid$/.test(cs.display)) kind = 'grid'
      else if (el.tagName === 'TR') kind = 'tr'
      else if (/^(block|inline-block|list-item|table-cell|flow-root)$/.test(cs.display)) {
        const kids = [...el.children].filter(visible)
        const boxes = kids.filter((c) => /^inline-/.test(getComputedStyle(c).display) || (getComputedStyle(c).display === 'inline' && paints(c)))
        const text = [...el.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim())
        const blocks = kids.some((c) => /^(block|flex|grid|table|list-item)$/.test(getComputedStyle(c).display))
        if (boxes.length && (text || boxes.length > 1) && !blocks) kind = 'inline'
      }
      if (!kind) continue
      const items = []
      const add = (parent) => {
        for (const c of parent.childNodes) {
          if (c.nodeType === 3) {
            if (kind !== 'grid' && kind !== 'tr' && c.textContent.trim()) items.push(c)
          } else if (c.nodeType === 1) {
            const d = getComputedStyle(c)
            if (d.display === 'contents') add(c)
            else if (visible(c) && d.position !== 'absolute' && d.position !== 'fixed') items.push(c)
          }
        }
      }
      add(el)
      if (items.length < 2) continue
      const recs = items
        .map((n) => {
          const cell = n.nodeType === 1 && (n.tagName === 'TD' || n.tagName === 'TH')
          const lines = textRects(n)
          const tall = lines.length ? Math.max(...lines.map((r) => r.height)) : 0
          const text = union(lines)
          return {
            n,
            outer: n.nodeType === 3 ? text : n.getBoundingClientRect(),
            box: drawn(n, cell),
            text,
            multi: lines.length > 1 && text.height > 1.6 * tall,
          }
        })
        .filter((r) => r.outer && r.box)
      const groups = []
      for (const r of [...recs].sort((a, b) => a.outer.top - b.outer.top)) {
        const g = groups.find((g) => Math.min(g.bottom, r.outer.bottom) - Math.max(g.top, r.outer.top) > 0.5 * Math.min(g.bottom - g.top, r.outer.height))
        if (g) {
          g.items.push(r)
          g.top = Math.min(g.top, r.outer.top)
          g.bottom = Math.max(g.bottom, r.outer.bottom)
        } else groups.push({ top: r.outer.top, bottom: r.outer.bottom, items: [r] })
      }
      for (const g of groups) {
        if (g.items.length < 2) continue
        examined[sec.id]++
        const R = el.getBoundingClientRect()
        const centre = kind === 'tr' ? (R.top + R.bottom) / 2 : (g.top + g.bottom) / 2
        for (const it of g.items) {
          const box = (it.box.top + it.box.bottom) / 2 - centre
          const text = it.text ? (it.text.top + it.text.bottom) / 2 - centre : null
          if (Math.abs(box) <= tol && (text === null || Math.abs(text) <= tol)) continue
          const label = cs.alignItems === 'baseline' ? 'baseline' : it.multi ? 'multi' : kind === 'inline' && it.n.nodeType === 3 ? 'text' : ''
          off.push({ section: sec.id, row: path(el, sec), kind, height: +(g.bottom - g.top).toFixed(1), item: name(it.n), box: +box.toFixed(1), text: text === null ? null : +text.toFixed(1), label })
        }
      }
    }
  }
  return { off, examined }
}

const port = 9300 + Math.floor(Math.random() * 600)
const profile = mkdtempSync(join(tmpdir(), 'measure-centres-'))
const proc = spawn(chrome, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--no-first-run', '--hide-scrollbars', `--window-size=${width},900`, 'about:blank'], { stdio: 'ignore' })
let code = 1
try {
  let target
  for (let i = 0; i < 100 && !target; i++) {
    try {
      target = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page')
    } catch {
      /* not listening yet */
    }
    if (!target) await new Promise((r) => setTimeout(r, 100))
  }
  if (!target) throw new Error('Chrome did not open a page')
  const ws = new WebSocket(target.webSocketDebuggerUrl)
  await new Promise((resolve, reject) => {
    ws.onopen = resolve
    ws.onerror = reject
  })
  let id = 0
  const pending = new Map()
  const waiting = []
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data)
    if (m.id && pending.has(m.id)) {
      const { resolve, reject } = pending.get(m.id)
      pending.delete(m.id)
      if (m.error) reject(new Error(m.error.message))
      else resolve(m.result)
    } else if (m.method === 'Page.loadEventFired') waiting.splice(0).forEach((f) => f())
  }
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      pending.set(++id, { resolve, reject })
      ws.send(JSON.stringify({ id, method, params }))
    })
  const evaluate = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? 'the page threw')
    return r.result.value
  }
  const load = (method, params) => {
    const loaded = new Promise((r) => waiting.push(r))
    return send(method, params).then(() => loaded)
  }
  await send('Page.enable')
  await send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: false })
  await load('Page.navigate', { url })
  await evaluate(`localStorage.setItem('aether-theme', ${JSON.stringify(theme)})`)
  await load('Page.reload', {})
  await evaluate('document.fonts.ready.then(() => new Promise((r) => setTimeout(r, 500)))')
  const { off, examined } = await evaluate(`(${measure.toString()})(${tol})`)
  const lines = Object.values(examined).reduce((a, b) => a + b, 0)
  console.log(`${url} theme ${theme}, ${width} px wide, tolerance ${tol} px`)
  console.log(`sections: ${Object.keys(examined).length}; lines examined: ${lines}`)
  console.log(Object.entries(examined).map(([s, n]) => `${s} ${n}`).join(', '))
  console.log(`items off: ${off.length}`)
  console.log(['section', 'row', 'kind', 'line h', 'item', 'box', 'text', 'label'].join(' | '))
  for (const o of off) console.log([o.section, o.row, o.kind, o.height, o.item, o.box, o.text ?? '-', o.label].join(' | '))
  code = Object.keys(examined).length ? 0 : 1
  if (!code) await send('Browser.close').catch(() => {})
} catch (e) {
  console.error(`measure-centres: ${e.message}`)
} finally {
  proc.kill()
  await removeWhenFree(profile)
}
process.exit(code)

/** Removes Chrome's profile folder, trying again while a Chrome process that has not exited yet still
 *  holds a file in it, for 20 seconds at most. rmSync's own maxRetries does not wait here: on Windows it
 *  throws EPERM at once for a file that another process holds open. A folder still held after that is
 *  named on stderr and left, since the measurement above is already printed. */
async function removeWhenFree(dir) {
  for (let waited = 0; ; waited += 250) {
    try {
      rmSync(dir, { recursive: true, force: true })
      return
    } catch (e) {
      if (waited >= 20_000) {
        console.error(`measure-centres: could not remove ${dir}: ${e.message}`)
        return
      }
      await new Promise((r) => setTimeout(r, 250))
    }
  }
}
