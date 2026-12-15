// @vitest-environment node
// What a field costs to mount, read in a browser: 450 TextFields and 450 Selects, half of them read only, bound as a
// record table binds its cells, mounted in one flush. It reads the flush's time and the forced style and layout after it
// (the median of five runs, after one warm run), and per field the component instances, the DOM nodes, the listeners
// added to its elements, and what a field at rest must not start: a listener on the document or the window, an observer,
// a measurement. Two known cases run first through the same counters, so a count it reports is one it can see. The times
// are printed and not bounded: they depend on the machine. See browserPage.ts for why this runs in Chrome.
import { beforeAll, describe, expect, it } from 'vitest'
import { bundle, partPath, withPage } from './browserPage'

const ENTRY = `
import { createApp, h, nextTick, ref } from 'vue'
import TextField from '${partPath('TextField.vue')}'
import Select from '${partPath('Select.vue')}'

const N = 450
const options = Array.from({ length: 8 }, (_, i) => ({ value: 'v' + i, label: 'Option ' + i }))
const groups = []
const noop = () => {}
const width = { width: '96px' }
/* A record table's free-text cell: the attributes and the five listeners it gives each field, made per render. */
const textField = (i) => h(TextField, {
  key: 't' + i, class: 'bench-cell', inputmode: 'decimal', autocomplete: 'off', modelValue: String(i * 1.5), readonly: i % 2 === 1,
  style: width, 'aria-label': 'Length of m' + i, 'aria-invalid': undefined, 'data-cell': 'm' + i + ':length',
  onInput: (e) => noop(e, i), onBlur: () => noop(i), onChange: (e) => noop(e, i), onKeydown: (e) => noop(e, i), onPaste: (e) => noop(e, i),
})
/* A record table's choice cell. */
const select = (i) => h(Select, {
  key: 's' + i, class: 'bench-cell', modelValue: 'v' + (i % 8), options, groups, readonly: i % 2 === 1,
  style: width, 'aria-label': 'Section of m' + i, 'aria-invalid': undefined, 'data-cell': 'm' + i + ':section',
  'onUpdate:modelValue': (v) => noop(v, i),
})
/* The floor: the elements each field draws, with the same attributes and listeners, made without a component. What a
   field costs above it is what the component itself costs. */
const bareText = (i) => h('input', {
  key: 'bt' + i, type: 'text', class: ['aether-textfield', 'bench-cell', { 'aether-textfield--readonly': i % 2 === 1 }],
  value: String(i * 1.5), readonly: i % 2 === 1, inputmode: 'decimal', autocomplete: 'off', style: width,
  'aria-label': 'Length of m' + i, 'data-cell': 'm' + i + ':length',
  onInput: [(e) => noop(e, i), noop], onBlur: [() => noop(i), noop], onChange: (e) => noop(e, i), onKeydown: [(e) => noop(e, i), noop], onPaste: (e) => noop(e, i),
})
const bareSelect = (i) => h('select', {
  key: 'bs' + i, class: ['aether-select', 'bench-cell', { 'aether-select--readonly': i % 2 === 1 }], value: 'v' + (i % 8),
  'aria-readonly': i % 2 === 1 || undefined, style: width, 'aria-label': 'Section of m' + i, 'data-cell': 'm' + i + ':section',
  onChange: noop, onMousedown: noop, onMouseup: noop, onKeydown: noop, onClick: noop, onKeyup: noop,
}, [
  h('button', { type: 'button', class: 'aether-select__button' }, [h('selectedcontent')]),
  ...options.map((o) => h('option', { key: o.value, value: o.value }, o.label)),
])
/* The known cases. A plain input with two listeners: no instance, one node, two listeners. A component drawing a span
   around a b that has one listener: one instance, two nodes, one listener. */
const Probe = { render: () => h('span', [h('b', { onClick: noop })]) }
const sets = {
  none: () => [],
  fields: () => Array.from({ length: N }, (_, i) => [textField(i), select(i)]).flat(),
  texts: () => Array.from({ length: N }, (_, i) => textField(i)),
  selects: () => Array.from({ length: N }, (_, i) => select(i)),
  bareTexts: () => Array.from({ length: N }, (_, i) => bareText(i)),
  bareSelects: () => Array.from({ length: N }, (_, i) => bareSelect(i)),
  inputs: () => Array.from({ length: 2 * N }, (_, i) => h('input', { key: i, class: 'bench-cell', onInput: noop, onBlur: noop })),
  probes: () => Array.from({ length: 2 * N }, (_, i) => h(Probe, { key: i, class: 'bench-cell' })),
}
const shown = ref('none')
const app = createApp({
  render: () => h('div', { id: 'bench', style: 'display: flex; flex-wrap: wrap; gap: 4px; width: 880px' }, sets[shown.value]()),
})
/* The root's internal instance: a production build keeps no app._instance, and $ on the public instance is the internal one. */
const rootInstance = app.mount('#app').$
const root = document.getElementById('bench')
const frames = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))

/* The component instances under the bench's own element, by walking the rendered tree. */
function instances() {
  let n = 0
  const visit = (v) => {
    if (!v || typeof v !== 'object') return
    if (v.component) {
      n++
      visit(v.component.subTree)
      return
    }
    if (Array.isArray(v.children)) v.children.forEach(visit)
  }
  ;(rootInstance.subTree.children || []).forEach(visit)
  return n
}
/* Every node under the bench's element (elements, text and comments), the element itself left out. */
function nodes() {
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_ALL)
  let n = 0
  while (walk.nextNode()) n++
  return n
}

/* One mount with counters on: addEventListener on an element, on the document or the window, each observer made, and
   each measuring call, from the set's flush to two frames after it. */
async function count(set) {
  shown.value = 'none'
  await nextTick()
  await frames()
  const c = { element: 0, global: 0, observers: 0, measures: 0 }
  const undo = []
  const wrap = (owner, name, fn) => {
    const orig = owner[name]
    owner[name] = fn(orig)
    undo.push(() => (owner[name] = orig))
  }
  wrap(EventTarget.prototype, 'addEventListener', (orig) => function (...a) {
    if (this === document || this === window) c.global++
    else c.element++
    return orig.apply(this, a)
  })
  for (const name of ['ResizeObserver', 'MutationObserver', 'IntersectionObserver']) {
    wrap(window, name, (Orig) => class extends Orig { constructor(...a) { super(...a); c.observers++ } })
  }
  for (const name of ['getBoundingClientRect', 'getClientRects']) {
    wrap(Element.prototype, name, (orig) => function (...a) { c.measures++; return orig.apply(this, a) })
  }
  wrap(window, 'getComputedStyle', (orig) => function (...a) { c.measures++; return orig.apply(window, a) })
  try {
    shown.value = set
    await nextTick()
    await frames()
  } finally {
    undo.reverse().forEach((f) => f())
  }
  const cells = root.querySelectorAll('.bench-cell').length
  return { cells, instances: instances(), nodes: nodes(), ...c }
}

/* The flush that mounts a set, and the style and layout it forces after it, in milliseconds. */
async function time(set) {
  shown.value = 'none'
  await nextTick()
  await frames()
  const t0 = performance.now()
  shown.value = set
  await nextTick()
  const t1 = performance.now()
  void document.body.offsetHeight
  const t2 = performance.now()
  return [t1 - t0, t2 - t1]
}
const median = (xs) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)]
async function timed(set) {
  await time(set)
  const runs = []
  for (let i = 0; i < 5; i++) runs.push(await time(set))
  return { mount: median(runs.map((r) => r[0])), layout: median(runs.map((r) => r[1])), mounts: runs.map((r) => Math.round(r[0] * 10) / 10) }
}

window.bench = async () => {
  const counts = {}
  for (const set of ['inputs', 'probes', 'texts', 'selects', 'fields', 'bareTexts', 'bareSelects']) counts[set] = await count(set)
  const times = {}
  for (const set of ['fields', 'texts', 'selects', 'bareTexts', 'bareSelects']) times[set] = await timed(set)
  shown.value = 'none'
  await nextTick()
  return { counts, times }
}
`

type Counted = 'inputs' | 'probes' | 'texts' | 'selects' | 'fields' | 'bareTexts' | 'bareSelects'
type Timed = 'fields' | 'texts' | 'selects' | 'bareTexts' | 'bareSelects'
type Count = { cells: number; instances: number; nodes: number; element: number; global: number; observers: number; measures: number }
type Time = { mount: number; layout: number; mounts: number[] }
type Read = { counts: Record<Counted, Count>; times: Record<Timed, Time> }

const N = 450
const per = (c: Count) => ({ instances: c.instances / c.cells, nodes: c.nodes / c.cells, listeners: c.element / c.cells })

describe('the cost of mounting a field, read in a browser', () => {
  let read: Read
  beforeAll(async () => {
    read = await withPage(await bundle(ENTRY, 'aether-select'), async (page) => (await page.evaluate('window.bench()')) as Read, { width: 900, height: 700 })
    const f = (x: number) => Math.round(x * 100) / 100
    const time = (name: Timed) => [name, { mount: f(read.times[name].mount), layout: f(read.times[name].layout), runs: read.times[name].mounts }]
    const row = (name: Counted) => ({ name, ...Object.fromEntries(Object.entries(per(read.counts[name])).map(([k, v]) => [k, f(v)])) })
    console.log(`field mount ms: ${JSON.stringify(Object.fromEntries((['fields', 'texts', 'selects', 'bareTexts', 'bareSelects'] as const).map(time)))}`)
    console.log(`field counts per field: ${JSON.stringify((['texts', 'selects', 'fields', 'bareTexts', 'bareSelects'] as const).map(row))}`)
  }, 120_000)

  it('counts the known cases as they are made', () => {
    expect(read.counts.inputs).toMatchObject({ cells: 2 * N, instances: 0, nodes: 2 * N, element: 4 * N, global: 0, observers: 0 })
    expect(read.counts.probes).toMatchObject({ cells: 2 * N, instances: 2 * N, nodes: 4 * N, element: 2 * N, global: 0, observers: 0 })
  })

  it('mounts every field it counts, one instance each, and its floor with none', () => {
    expect(read.counts.texts).toMatchObject({ cells: N, instances: N })
    expect(read.counts.selects).toMatchObject({ cells: N, instances: N })
    expect(read.counts.fields).toMatchObject({ cells: 2 * N, instances: 2 * N })
    expect(read.counts.bareTexts).toMatchObject({ cells: N, instances: 0, nodes: N })
    expect(read.counts.bareSelects).toMatchObject({ cells: N, instances: 0 })
  })

  it('starts nothing at rest that only a focused or open field uses: no document or window listener, observer or measuring', () => {
    for (const set of ['texts', 'selects', 'fields'] as const) expect(read.counts[set], set).toMatchObject({ global: 0, observers: 0, measures: 0 })
  })

  it('times the mount of each set', () => {
    for (const set of ['fields', 'texts', 'selects', 'bareTexts', 'bareSelects'] as const) {
      expect(read.times[set].mounts).toHaveLength(5)
      expect(read.times[set].mount).toBeGreaterThan(0)
    }
  })
})
