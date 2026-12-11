// @vitest-environment node
// RadioGroup options in their tones, mounted live in a browser: a chosen toned option draws in its tone in the separate,
// tiles and joined looks, an untoned one in the selection colour, the separate look's words in the ink, and the roles and
// keys the group's own. See browserPage.ts for why this runs in Chrome.
import { beforeAll, describe, expect, it } from 'vitest'
import { axProp, bundle, partPath, withPage, type Ax } from './browserPage'

const STANDINGS = [
  { value: 'promote', label: 'Promote', tone: 'info' },
  { value: 'shortlist', label: 'Shortlist', tone: 'warning' },
  { value: 'reject', label: 'Reject', tone: 'danger' },
  { value: 'park', label: 'Park' },
]
const SYSTEMS = [
  { value: 'si', label: 'SI', line: 'kN, m', tone: 'warning' },
  { value: 'us', label: 'US', line: 'kip, ft', tone: 'warning' },
]
const ENTRY = `
import { createApp, h, ref } from 'vue'
import RadioGroup from '${partPath('RadioGroup.vue')}'
const standing = ref('shortlist'), units = ref('si'), joined = ref('reject')
createApp({
  render: () => h('div', { style: 'width: 520px; padding: 20px; display: grid; gap: 12px' }, [
    h('button', { id: 'before' }, 'before'),
    h(RadioGroup, { id: 'standing', ariaLabel: 'Standing', options: ${JSON.stringify(STANDINGS)}, modelValue: standing.value, 'onUpdate:modelValue': (v) => { standing.value = v } }),
    h(RadioGroup, { id: 'units', ariaLabel: 'Units', variant: 'tiles', options: ${JSON.stringify(SYSTEMS)}, modelValue: units.value, 'onUpdate:modelValue': (v) => { units.value = v } }),
    h(RadioGroup, { id: 'joined', ariaLabel: 'Joined', variant: 'joined', options: ${JSON.stringify(STANDINGS)}, modelValue: joined.value, 'onUpdate:modelValue': (v) => { joined.value = v } }),
  ]),
}).mount('#app')
`

type Drawn = { group: string; value: string; checked: string | null; border: string; background: string; color: string; mark: string | null }
type Read = { tokens: Record<string, string>; ink: string; drawn: Drawn[]; steps: { step: string; checked: string; focused: string }[]; ax: Ax[] }

const draw = `[...document.querySelectorAll('[role="radio"]')].map((b) => { const s = getComputedStyle(b), m = b.querySelector('.aether-radiogroup__mark')
  return { group: b.closest('[role="radiogroup"]').id, value: b.dataset.rv, checked: b.getAttribute('aria-checked'), border: s.borderTopColor, background: s.backgroundColor, color: s.color, mark: m ? getComputedStyle(m).backgroundColor : null } })`

describe('RadioGroup options in their tones, mounted in a browser', () => {
  let read: Read
  beforeAll(async () => {
    read = await withPage(await bundle(ENTRY, 'aether-radiogroup--separate'), async (page) => {
      const colour = (expr: string) => page.evaluate(`(() => { const e = document.createElement('i'); e.style.color = ${JSON.stringify(expr)}; document.body.appendChild(e); const c = getComputedStyle(e).color; e.remove(); return c })()`) as Promise<string>
      const tokens: Record<string, string> = {}
      for (const t of ['info', 'warning', 'danger']) tokens[t] = await colour(`var(--aether-tone-${t})`)
      tokens.selected = await colour('var(--aether-selected)')
      tokens.dangerWash = (await page.evaluate(`(() => { const e = document.createElement('i'); e.style.background = 'var(--aether-tone-danger-wash)'; document.body.appendChild(e); const c = getComputedStyle(e).backgroundColor; e.remove(); return c })()`)) as string
      const ink = await colour('var(--aether-ink)')
      const drawn = (await page.evaluate(draw)) as Drawn[]
      const steps: Read['steps'] = []
      const state = async (step: string) => steps.push({ step, ...((await page.evaluate(`({ checked: document.querySelector('#standing [aria-checked="true"]')?.dataset.rv ?? '', focused: document.activeElement?.dataset?.rv ?? '' })`)) as { checked: string; focused: string }) })
      await page.evaluate(`document.getElementById('before').focus()`)
      for (const k of ['Tab', 'ArrowRight', 'ArrowRight', 'Home']) {
        await page.key(k)
        await state(k)
        // the moment Park, an untoned option, is the chosen one
        if (steps.length === 3) drawn.push(...((await page.evaluate(draw)) as Drawn[]).filter((d) => d.group === 'standing').map((d) => ({ ...d, group: 'standing-park' })))
      }
      const afterKeys = (await page.evaluate(draw)) as Drawn[]
      drawn.push(...afterKeys.filter((d) => d.group === 'standing').map((d) => ({ ...d, group: 'standing-after' })))
      const ax = await Promise.all(['promote', 'shortlist'].map((v) => page.ax(`#standing [data-rv="${v}"]`)))
      return { tokens, ink, drawn, steps, ax }
    })
  }, 90_000)

  const at = (group: string, value: string) => read.drawn.find((d) => d.group === group && d.value === value)!

  it('draws a chosen toned option of the separate look with its tone’s edge, and its words in the ink', () => {
    const chosen = at('standing', 'shortlist')
    expect(chosen.checked).toBe('true')
    expect(chosen.border).toBe(read.tokens.warning)
    expect(chosen.color).toBe(read.ink)
    expect(at('standing', 'promote').border).not.toBe(read.tokens.info)
  })

  it('draws a chosen untoned option in the selection colour, as before', () => {
    const park = at('standing-park', 'park')
    expect(park.checked).toBe('true')
    expect(park.border).toBe(read.tokens.selected)
    expect(park.color).toBe(read.tokens.selected)
    expect(at('standing-after', 'promote').border).toBe(read.tokens.info)
  })

  it('draws a chosen toned tile with its tone’s edge and mark', () => {
    const si = at('units', 'si')
    expect(si.border).toBe(read.tokens.warning)
    expect(si.mark).toBe(read.tokens.warning)
    expect(at('units', 'us').mark).not.toBe(read.tokens.warning)
  })

  it('draws a chosen toned segment of the joined strip in its tone’s wash, where an untoned one takes the panel grey', () => {
    const reject = at('joined', 'reject')
    expect(reject.checked).toBe('true')
    expect(reject.background).toBe(read.tokens.dangerWash)
    expect(reject.background).not.toBe(at('joined', 'park').background)
  })

  it('keeps the group’s roles and keys: one stop, the arrows and Home move the choice', () => {
    expect(read.steps).toEqual([
      { step: 'Tab', checked: 'shortlist', focused: 'shortlist' },
      { step: 'ArrowRight', checked: 'reject', focused: 'reject' },
      { step: 'ArrowRight', checked: 'park', focused: 'park' },
      { step: 'Home', checked: 'promote', focused: 'promote' },
    ])
    expect(read.ax.map((a) => [a?.role?.value, a?.name?.value, axProp(a, 'checked')])).toEqual([
      ['radio', 'Promote', 'true'],
      ['radio', 'Shortlist', 'false'],
    ])
  })
})
