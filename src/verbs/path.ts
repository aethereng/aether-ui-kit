import type { Json } from './contracts'
import { PROTO_KEY } from './json'

/** One step of a path: a field name, or the text inside brackets (an id, or a position when the value is a list). */
export type Step = { field: string } | { bracket: string }

const RESERVED = new Set(['.', '[', ']', '{', '}', '~'])
/** The reserved characters an id may not hold: all but the dot, which a path reads inside brackets as part of the id. */
const ID_RESERVED = new Set(['[', ']', '{', '}', '~'])

/**
 * A dotted path of fields with ids and positions in brackets: `box[b1].Size.width`, `box[b1].Tags[0]`, `box[v1.2].Size`.
 * An id holds no reserved character but the dot (see isValidId), so every id is addressable. Null when the text
 * does not read as a path; an empty text is the root, which has no steps.
 */
export function parsePath(text: string): Step[] | null {
  const steps: Step[] = []
  let i = 0
  while (i < text.length) {
    const c = text[i]!
    if (c === '[') {
      const end = text.indexOf(']', i + 1)
      if (end < 0) return null
      const inside = text.slice(i + 1, end)
      if (inside === '' || [...inside].some((ch) => ID_RESERVED.has(ch))) return null
      steps.push({ bracket: inside })
      i = end + 1
      continue
    }
    if (c === '.') {
      if (steps.length === 0 || i + 1 >= text.length || text[i + 1] === '.' || text[i + 1] === '[') return null
      i += 1
      continue
    }
    if (RESERVED.has(c)) return null
    let j = i
    while (j < text.length && !RESERVED.has(text[j]!)) j++
    steps.push({ field: text.slice(i, j) })
    i = j
  }
  return steps
}

const isObject = (v: Json | undefined): v is { [k: string]: Json } => v !== null && typeof v === 'object' && !Array.isArray(v)

/** The value at the path, or undefined where the value holds nothing there. */
export function resolvePath(root: Json, steps: readonly Step[]): Json | undefined {
  let at: Json | undefined = root
  for (const s of steps) {
    const key = 'field' in s ? s.field : s.bracket
    if (Array.isArray(at)) {
      if (!/^(0|[1-9][0-9]*)$/.test(key)) return undefined
      at = at[Number(key)]
    } else if (isObject(at)) {
      at = Object.prototype.hasOwnProperty.call(at, key) ? at[key] : undefined
    } else return undefined
    if (at === undefined) return undefined
  }
  return at
}

const CONTROL = /\p{Cc}/u

/** Why text may not be the id of a new entity, in the words of its refusal; null where it may be one. */
function idFault(id: string): string | null {
  if (id === '') return 'it is empty'
  if (id === PROTO_KEY) return `it is named ${PROTO_KEY}`
  if (id.startsWith('#')) return "it starts with '#'"
  const chars = [...id]
  if (chars.some((ch) => CONTROL.test(ch))) return 'it holds a control character'
  const reserved = chars.find((ch) => ID_RESERVED.has(ch))
  if (reserved !== undefined) return `it holds the reserved character '${reserved}'`
  if (chars.some((ch) => ch !== ' ' && ch.trim() === '')) return 'it holds whitespace other than a space'
  if (id.trim() === '') return 'it holds only spaces'
  if (id.startsWith(' ') || id.endsWith(' ')) return 'it starts or ends with a space'
  if (id.includes('  ')) return 'it holds two spaces in a row'
  return null
}

/**
 * Whether text may be the id of a new entity: it is not empty and not the key `__proto__`, which stored content cannot hold
 * (see PROTO_KEY), so an id never sets the prototype of an object that is keyed by it; it does not start with `#`; and it
 * holds no control character and no reserved character except the dot. An id may hold a dot, as v1.2 does: a path reads it
 * inside brackets. It may hold single spaces between other characters, as HE 220 A does; any other whitespace, a space at
 * either end, and two spaces in a row are refused, so two ids never differ by spacing a reader cannot see.
 */
export function isValidId(id: string): boolean {
  return idFault(id) === null
}

/** Whether text may be the name of a kind, a prefix or a group: an id that holds no dot and no space, since a kind is named as a field of a path. */
export function isValidName(name: string): boolean {
  return isValidId(name) && !name.includes('.') && !name.includes(' ')
}

/** The refusal of an id isValidId refuses: the one thing it may not be, in one place for every entry that checks. */
export const notAnId = (id: string): string => `'${id}' cannot be an id: ${idFault(id) ?? 'it is refused'}`
