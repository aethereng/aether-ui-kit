import { describe, it, expect } from 'vitest'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parse } from 'vue/compiler-sfc'
import type { Component } from 'vue'
import { COMPONENTS, type CompMeta } from '../gallery/meta'

/* THE GALLERY'S API TABLES AGAINST THE PARTS THEMSELVES.
 *
 * meta.ts types every prop, emit and slot row by hand, and its header says what happens when a
 * signature moves and the file does not: the gallery is lying. This reads each part's real API from
 * the part (its compiled props and emits, and the <slot> elements its template renders) and
 * compares it with the rows, both ways: a row for something the part does not have, and something
 * the part has with no row. It also asks every part the package exports for a page and an example.
 *
 * The population is the exports map, not a list kept here: a part added to the package is checked
 * the day it is exported. */

const HERE = dirname(fileURLToPath(import.meta.url))
const ROOT = resolve(HERE, '../..')
const SRC = resolve(HERE, '..')
const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')) as {
  exports: Record<string, { import: string }>
}

/* Exports that draw nothing, so they have no page and no example. Each says why; an export that is
   neither a .vue part nor named here fails below, so a new kind of export cannot pass unseen. */
const DRAWS_NOTHING: Record<string, string> = {
  './property-editor/core': 'the coercion and validation engine under PropertyEditor and NumberField: plain TypeScript, no markup',
  './controls/core': 'the framework-free cores under the controls: keyboard models, option types, pure functions',
  './controls/composables': 'Vue composables the parts share; they hold behaviour and render nothing',
  './theme/core': 'reads and resolves the --aether-* tokens; plain TypeScript',
  './theme/refs': 'reactive refs over the theme core; no template',
  './verbs': 'the verb registry and its functions; no template',
  './records/core': 'the record model under RecordField and RecordTable: units, checks, rows; plain TypeScript',
  './viz/core/gantt': 'the Gantt layout and drag arithmetic in day indices; plain TypeScript',
  './viz/core': 'the force layout and view transform under NetworkGraph; plain TypeScript',
  './styles': "the kit's stylesheet and its fallback tokens; a CSS file, imported once by a host",
}

/* Parts that ship and have no page yet. Carried from the guard this one replaces; a part leaves
   this list when its page lands, and nothing may join it. */
const NO_PAGE_YET = ['Icon', 'RecordField', 'RecordTable']

type Api = { props: Map<string, boolean>; emits: Set<string>; slots: Set<string> }

/** The <slot> elements a template renders, by name: `default` for an unnamed one. A slot whose
 *  name is bound (`:name`) comes back as `[expr]`, which no row can match, so it fails where a
 *  reader can see it. */
function slotsOfTemplate(sfc: string): string[] {
  const { descriptor } = parse(sfc)
  const out = new Set<string>()
  type Node = { type: number; tag?: string; props?: Prop[]; children?: Node[] }
  type Prop = { type: number; name: string; value?: { content: string }; arg?: { content: string }; exp?: { content: string } }
  const walk = (n: Node) => {
    if (n.type === 1 && n.tag === 'slot') {
      const p = n.props?.find((x) => (x.type === 6 && x.name === 'name') || (x.type === 7 && x.arg?.content === 'name'))
      out.add(!p ? 'default' : p.type === 6 ? p.value!.content : `[${p.exp?.content}]`)
    }
    for (const c of n.children ?? []) walk(c)
  }
  if (descriptor.template?.ast) walk(descriptor.template.ast as unknown as Node)
  return [...out]
}

/** The part's API as Vue compiled it. `required` is the compiler's: a prop with a default, or an
 *  optional type, is not required. */
function apiOf(C: Component, sfc: string): Api {
  const c = C as { props?: Record<string, unknown> | string[]; emits?: Record<string, unknown> | string[] }
  const props = new Map<string, boolean>()
  if (Array.isArray(c.props)) for (const k of c.props) props.set(k, false)
  else for (const [k, d] of Object.entries(c.props ?? {})) props.set(k, !!(d && typeof d === 'object' && (d as { required?: boolean }).required))
  const emits = new Set(Array.isArray(c.emits) ? c.emits : Object.keys(c.emits ?? {}))
  /* defineModel('x') compiles to a prop `x`, an emit `update:x` and a prop `xModifiers` that carries
     v-model's modifiers. The last is the compiler's, never the author's, so it is read off the
     binding rather than documented: dropped only where its model's prop and emit are both there. */
  for (const k of [...props.keys()]) {
    const m = /^(.*)Modifiers$/.exec(k)
    if (!m) continue
    const model = m[1] === 'model' ? 'modelValue' : m[1]!
    if (props.has(model) && emits.has(`update:${model}`)) props.delete(k)
  }
  return { props, emits, slots: new Set(slotsOfTemplate(sfc)) }
}

/* One row may document several props that act alike: `min / max / step`. An exposed method is
   written `zoomIn()`; props and emits never carry the brackets, but the split is shared. */
const rowNames = (n: string) => n.split('/').map((s) => s.trim())

/** Every way the rows and the part disagree, as sentences. Empty means they agree. */
function apiDiff(name: string, real: Api, meta: Pick<CompMeta, 'props' | 'emits' | 'slots'>): string[] {
  const out: string[] = []
  const metaProps = new Map<string, string>()
  for (const r of meta.props) for (const n of rowNames(r.name)) metaProps.set(n, r.type)
  for (const n of metaProps.keys()) if (!real.props.has(n)) out.push(`${name}: meta.ts documents prop \`${n}\`, which the part does not have`)
  for (const n of real.props.keys()) if (!metaProps.has(n)) out.push(`${name}: prop \`${n}\` has no row in meta.ts`)
  /* The rows mark an optional prop with a trailing `?` on its type, and the reader takes a prop
     without one as required. So the marker is part of the row, and is checked against the compiler. */
  for (const [n, type] of metaProps) {
    if (!real.props.has(n)) continue
    const optional = type.trim().endsWith('?')
    const required = real.props.get(n)!
    if (optional === required) {
      out.push(`${name}: prop \`${n}\` is ${required ? 'required' : 'optional'}, and its row says ${optional ? 'optional' : 'required'}`)
    }
  }
  const metaEmits = new Set((meta.emits ?? []).map((r) => r.name))
  for (const n of metaEmits) if (!real.emits.has(n)) out.push(`${name}: meta.ts documents emit \`${n}\`, which the part does not emit`)
  for (const n of real.emits) if (!metaEmits.has(n)) out.push(`${name}: emit \`${n}\` has no row in meta.ts`)
  const metaSlots = new Set((meta.slots ?? []).map((r) => r.name))
  for (const n of metaSlots) if (!real.slots.has(n)) out.push(`${name}: meta.ts documents slot \`${n}\`, which the part does not render`)
  for (const n of real.slots) if (!metaSlots.has(n)) out.push(`${name}: slot \`${n}\` has no row in meta.ts`)
  return out
}

const PARTS = Object.entries(pkg.exports)
  .filter(([, v]) => v.import.endsWith('.vue'))
  .map(([key, v]) => ({ key, file: join(ROOT, v.import), subpath: '@aether/ui-kit/' + key.replace(/^\.\//, '') }))

describe('every export is a part with a page, or draws nothing and says why', () => {
  it('finds the parts and the exempt modules in the exports map', () => {
    /* Counted, so a filter that matched nothing cannot read as a pass. */
    expect(PARTS.length).toBeGreaterThan(30)
    const others = Object.entries(pkg.exports).filter(([, v]) => !v.import.endsWith('.vue'))
    expect(others.map(([k]) => k).sort()).toEqual(Object.keys(DRAWS_NOTHING).sort())
  })

  const app = readFileSync(join(SRC, 'gallery', 'App.vue'), 'utf8')

  it.each(PARTS)('$key has a page in meta.ts and an example the page renders', async ({ file, subpath }) => {
    const C = (await import(/* @vite-ignore */ file)).default as { __name?: string }
    const name = C.__name!
    expect(name, `precondition: ${file} compiled with a name`).toBeTruthy()
    const meta = COMPONENTS.find((c) => c.subpath === subpath)
    if (NO_PAGE_YET.includes(name)) {
      expect(meta, `${name} has a page now: take it off NO_PAGE_YET`).toBeUndefined()
      return
    }
    expect(meta, `${subpath} has no page in meta.ts`).toBeDefined()
    expect(meta!.name, `${subpath}: the page is named for another part`).toBe(name)
    expect(existsSync(join(SRC, 'gallery', 'examples', `${name}Example.vue`)), `${name}Example.vue`).toBe(true)
    const at = app.indexOf(`c.id === '${meta!.id}'`)
    expect(at, `App.vue has no branch for ${meta!.id}`).toBeGreaterThan(0)
    const branch = app.slice(at, app.indexOf('</GSection>', at))
    expect(branch).toContain(`<${name}Example />`)
  })

  it('and the README names the parts that have no page yet', () => {
    const readme = readFileSync(join(ROOT, 'README.md'), 'utf8')
    const start = readme.indexOf('\n## Gallery')
    expect(start, 'precondition: the section was found').toBeGreaterThan(0)
    const section = readme.slice(start, readme.indexOf('\n## ', start + 1))
    for (const name of NO_PAGE_YET) expect(section).toContain(`\`${name}\``)
    if (NO_PAGE_YET.length) expect(section).not.toMatch(/every component/i)
  })

  it('and every page is for a part the package exports', () => {
    const exported = new Set(PARTS.map((p) => p.subpath))
    expect(COMPONENTS.filter((c) => !exported.has(c.subpath)).map((c) => c.id)).toEqual([])
  })
})

describe("meta.ts's rows are the parts' props, emits and slots, both ways", () => {
  it.each(PARTS)('$key', async ({ file, subpath }) => {
    const meta = COMPONENTS.find((c) => c.subpath === subpath)
    if (!meta) return // a part with no page yet; the block above holds it to NO_PAGE_YET
    const C = (await import(/* @vite-ignore */ file)).default as Component
    const real = apiOf(C, readFileSync(file, 'utf8'))
    /* Precondition: the part was read. A part with neither props nor emits nor slots would compare
       clean against empty rows, so say so if one ever turns up rather than pass it. */
    expect(real.props.size + real.emits.size + real.slots.size, `${meta.name}: nothing was read`).toBeGreaterThan(0)
    expect(apiDiff(meta.name, real, meta)).toEqual([])
  })
})

describe('the comparison can see, in each direction', () => {
  /* Seeded cases, so a comparator that always agrees cannot pass the block above. Built on a real
     part's real API, then one fact moved. */
  const pick = () => {
    const meta = COMPONENTS.find((c) => c.id === 'dialog')!
    const file = join(SRC, 'controls', 'vue', 'Dialog.vue')
    return { meta, file }
  }
  const realOf = async (file: string) =>
    apiOf((await import(/* @vite-ignore */ file)).default as Component, readFileSync(file, 'utf8'))

  it('the same rows come back with nothing to say', async () => {
    const { meta, file } = pick()
    expect(apiDiff('Dialog', await realOf(file), meta)).toEqual([])
  })

  it('a row for a prop the part does not have', async () => {
    const { meta, file } = pick()
    const seeded = { ...meta, props: [...meta.props, { name: 'size', type: 'number?' }] }
    expect(apiDiff('Dialog', await realOf(file), seeded)).toEqual([
      'Dialog: meta.ts documents prop `size`, which the part does not have',
    ])
  })

  it('a prop of the part with no row', async () => {
    const { meta, file } = pick()
    const seeded = { ...meta, props: meta.props.filter((p) => p.name !== 'maxWidth') }
    expect(apiDiff('Dialog', await realOf(file), seeded)).toEqual(['Dialog: prop `maxWidth` has no row in meta.ts'])
  })

  it('an optional prop whose row reads as required', async () => {
    const { meta, file } = pick()
    const seeded = { ...meta, props: meta.props.map((p) => (p.name === 'title' ? { ...p, type: 'string' } : p)) }
    expect(apiDiff('Dialog', await realOf(file), seeded)).toEqual([
      'Dialog: prop `title` is optional, and its row says required',
    ])
  })

  it('an emit in each direction', async () => {
    const { meta, file } = pick()
    const extra = { ...meta, emits: [...(meta.emits ?? []), { name: 'close', type: '[]' }] }
    const none = { ...meta, emits: [] }
    const real = await realOf(file)
    expect(apiDiff('Dialog', real, extra)).toEqual(['Dialog: meta.ts documents emit `close`, which the part does not emit'])
    expect(apiDiff('Dialog', real, none)).toEqual(['Dialog: emit `update:open` has no row in meta.ts'])
  })

  it('a slot in each direction', async () => {
    const { meta, file } = pick()
    const extra = { ...meta, slots: [...(meta.slots ?? []), { name: 'header', type: 'no props' }] }
    const fewer = { ...meta, slots: (meta.slots ?? []).filter((s) => s.name !== 'footer') }
    const real = await realOf(file)
    expect(apiDiff('Dialog', real, extra)).toEqual(['Dialog: meta.ts documents slot `header`, which the part does not render'])
    expect(apiDiff('Dialog', real, fewer)).toEqual(['Dialog: slot `footer` has no row in meta.ts'])
  })

  it('the slot reader finds an unnamed, a named and a bound slot', () => {
    const sfc = '<template><div><slot /><span v-if="x"><slot name="aside" /></span><slot :name="n" /></div></template>'
    expect(slotsOfTemplate(sfc)).toEqual(['default', 'aside', '[n]'])
  })
})
