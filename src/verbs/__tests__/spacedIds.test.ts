// @vitest-environment node
// An id that holds single spaces, as a catalogue designation does (HE 220 A), on each way an id travels through the store:
// offered to a create, named by a reference from another entity and checked there, named by a verb's input, read by a path,
// carried by undo and redo, saved in a snapshot and opened from one. Beside it, each text an id still may not be, refused
// with the one reason that applies.
import { describe, expect, it } from 'vitest'
import { createRegistry, createStore, isValidId, notAnId, openVerb, type Call, type Json, type Outcome } from '..'
import { person, toyRegistry } from './toy'

const SPACED = 'HE 220 A'
const offered = (id: string, name = 'a'): Call => ({ verb: 'box.create', input: { name, w: 1, h: 1, id } })
const asImporter = { ...person, allowOfferedIds: true }
const messagesOf = (r: Outcome): string[] => (r.ok ? [] : r.refusal.issues.map((i) => i.message))

describe('an id that holds single spaces', () => {
  it('is taken when offered, and a reference, a verb, a path, undo and redo all reach it', () => {
    const store = createStore(toyRegistry())
    expect(store.run([offered(SPACED, 'beam')], asImporter)).toMatchObject({ ok: true })
    expect(store.ids('box')).toEqual([SPACED])
    expect(store.run([{ verb: 'label.create', input: { on: SPACED, text: 'picked' } }], person)).toMatchObject({ ok: true })
    expect(store.read('entity.refs', { kind: 'box', id: SPACED })).toEqual({ ok: true, value: [{ kind: 'label', id: 'l1', component: 'On', at: '/On' }] })
    expect(store.run([{ verb: 'box.rename', input: { id: SPACED, name: 'column' } }], person)).toMatchObject({ ok: true })
    expect(store.read('model.read', { path: `box[${SPACED}].Name` })).toEqual({ ok: true, value: { found: true, value: 'column' } })
    expect(store.read('model.read', { path: `label[l1].On.id` })).toEqual({ ok: true, value: { found: true, value: SPACED } })
    expect(store.undo('person')).toMatchObject({ ok: true })
    expect(store.get('box', SPACED)?.Name).toBe('beam')
    expect(store.redo('person')).toMatchObject({ ok: true })
    expect(store.get('box', SPACED)?.Name).toBe('column')
  })

  it('is a different id from the same words spaced otherwise, so a reference to that one finds nothing', () => {
    const store = createStore(toyRegistry())
    store.run([offered(SPACED)], asImporter)
    const r = store.run([{ verb: 'label.create', input: { on: 'HE220A', text: 'x' } }], person)
    expect(r.ok).toBe(false)
    expect(store.ids('label')).toEqual([])
  })

  it('is kept by a snapshot, a store built on it, and an open of it', () => {
    const registry = toyRegistry((r) => {
      r.kind('workspace', { prefix: 'w' })
      r.verb(openVerb(r, 'workspace'))
    })
    const store = createStore(registry)
    store.run([offered(SPACED, 'beam'), { verb: 'label.create', input: { on: SPACED, text: 't' } }], asImporter)
    const saved = store.snapshot()
    const built = createStore(registry, { base: saved })
    expect([built.ids('box'), built.get('label', 'l1')?.On]).toEqual([[SPACED], { kind: 'box', id: SPACED }])
    const other = createStore(registry)
    const opened = other.run([{ verb: 'workspace.open', input: { snapshot: JSON.parse(JSON.stringify(saved)) as Json } }], person)
    expect(opened).toMatchObject({ ok: true })
    expect(other.hash()).toBe(store.hash())
  })
})

describe('a text that may still not be an id', () => {
  const nbsp = String.fromCharCode(0xa0)
  const tab = String.fromCharCode(9)
  const bell = String.fromCharCode(7)
  it.each<[string, string, string]>([
    ['empty', '', 'it is empty'],
    ['only spaces', '   ', 'it holds only spaces'],
    ['a space at the start', ' HE 220 A', 'it starts or ends with a space'],
    ['a space at the end', 'HE 220 A ', 'it starts or ends with a space'],
    ['two spaces in a row', 'HE  220 A', 'it holds two spaces in a row'],
    ['a no-break space', `HE${nbsp}220`, 'it holds whitespace other than a space'],
    ['a tab', `HE${tab}220`, 'it holds a control character'],
    ['another control character', `HE220${bell}`, 'it holds a control character'],
    ['a reserved character', 'HE[220]', "it holds the reserved character '['"],
    ['a leading hash', '#HE 220', "it starts with '#'"],
    ['the prototype key', '__proto__', 'it is named __proto__'],
  ])('is refused when it is %s, with that reason alone', (_title, id, reason) => {
    expect(isValidId(id)).toBe(false)
    expect(notAnId(id)).toBe(`'${id}' cannot be an id: ${reason}`)
    const store = createStore(toyRegistry())
    expect(messagesOf(store.run([offered(id)], asImporter))).toEqual([`'${id}' cannot be an id: ${reason}`])
    expect(store.ids('box')).toEqual([])
  })

  it('is refused in a snapshot being opened, naming the reason', () => {
    const registry = toyRegistry((r) => {
      r.kind('workspace', { prefix: 'w' })
      r.verb(openVerb(r, 'workspace'))
    })
    const r = createStore(registry).run([{ verb: 'workspace.open', input: { snapshot: { entities: { box: { 'HE  220 A': { Name: 'x' } } } } } }], person)
    expect(messagesOf(r)).toEqual(["'HE  220 A' cannot be an id: it holds two spaces in a row"])
  })

  it('is refused as the name of a kind, a prefix or a group when it holds a space, which an id may', () => {
    expect(isValidId('my box')).toBe(true)
    expect(() => createRegistry({ actors: ['person'] }).kind('my box', { prefix: 'b' })).toThrow(/must hold no reserved character, no whitespace/)
    expect(() => createRegistry({ actors: ['person'] }).kind('box', { prefix: 'b x' })).toThrow(/must hold no reserved character, no whitespace/)
  })
})
