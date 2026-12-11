import { describe, it, expect, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import Button from '../Button.vue'
import { declared } from '../../../__tests__/sfcRules'

/* The icon slot's failure modes are all silent: an icon-only button with no accessible name, a
 * plain Button whose box model changed because icon layout was applied unconditionally, or
 * labelHidden emptying a button that has no icon to show instead. */

const mounted: ReturnType<typeof mount>[] = []
afterEach(() => {
  mounted.forEach((w) => w.unmount())
  mounted.length = 0
})

function mountButton(props: Record<string, unknown> = {}, slots: Record<string, string> = {}) {
  const w = mount(Button, { props: { label: 'Fit view', ...props }, slots })
  mounted.push(w)
  return w
}

describe('Button: without an icon, nothing changes', () => {
  it('renders the label and does NOT take the icon layout class', () => {
    const w = mountButton()
    expect(w.text()).toBe('Fit view')
    expect(w.classes()).toContain('aether-button')
    expect(w.classes()).not.toContain('aether-button--icon')
  })

  it('ignores labelHidden when there is no icon, so the label stays visible', () => {
    const w = mountButton({ labelHidden: true })
    expect(w.text()).toBe('Fit view')
    expect(w.classes()).not.toContain('aether-button--icon-only')
  })
})

describe('Button: with an #icon slot', () => {
  const icon = { icon: '<svg data-test="glyph"></svg>' }

  it('renders the caller markup alongside the label', () => {
    const w = mountButton({}, icon)
    expect(w.find('[data-test="glyph"]').exists()).toBe(true)
    expect(w.text()).toBe('Fit view')
    expect(w.classes()).toContain('aether-button--icon')
  })

  it('hides the icon from assistive tech, since the label already names the action', () => {
    const w = mountButton({}, icon)
    expect(w.find('.aether-button__icon').attributes('aria-hidden')).toBe('true')
  })

  it('icon-only keeps the label as the ACCESSIBLE NAME', () => {
    const w = mountButton({ labelHidden: true }, icon)
    expect(w.text()).toBe('') // no visible label
    expect(w.attributes('aria-label')).toBe('Fit view') // still named
    expect(w.classes()).toContain('aether-button--icon-only')
  })

  it('does not set a redundant aria-label when the visible label is present', () => {
    expect(mountButton({}, icon).attributes('aria-label')).toBeUndefined()
  })
})

describe('Button: the tone set is closed', () => {
  it.each(['primary', 'warning', 'danger'] as const)('draws tone %s as its class, and no other tone', (tone) => {
    const w = mountButton({ tone })
    const tones = w.classes().filter((c) => /^aether-button--(primary|warning|danger)$/.test(c))
    expect(tones).toEqual([`aether-button--${tone}`])
  })

  it('draws no tone class without a tone, nor for a name outside the set', () => {
    // A caller without types can pass any string; it must not become a class an app rule could style.
    for (const tone of [undefined, 'hot']) {
      const w = mountButton({ tone })
      expect(w.classes().filter((c) => /^aether-button--(primary|warning|danger|hot)$/.test(c))).toEqual([])
    }
  })

  it('emits click, and does not when disabled', async () => {
    const w = mountButton()
    await w.trigger('click')
    expect(w.emitted('click')).toHaveLength(1)

    const d = mountButton({ disabled: true })
    await d.trigger('click')
    expect(d.emitted('click')).toBeUndefined()
  })
})

/* Everything below covers ground the kit had never exercised. `#icon` shipped with exactly one
 * consumer (the gallery example, passing a bare inline <svg>) and both real apps used text-only
 * Buttons. So the two things a host actually needs from an icon button, an icon COMPONENT and a
 * layout hook, had never once been tried. */
describe('Button: an icon component that wraps its <svg>', () => {
  /* Stands in for any icon library's component (Vuetify's <v-icon>, an inline-SVG set, a font
   * glyph): the point is that it renders a WRAPPER around whatever it draws, which is what the
   * kit's old `> svg` rule failed to see. */
  const IconComponent = {
    name: 'IconComponent',
    template: '<i class="lib-icon"><svg viewBox="0 0 16 16"><path d="M0 0h16v16H0z" /></svg></i>',
  }

  it('renders a caller component inside the icon slot', () => {
    // Slot content compiles in the PARENT's scope, which is the whole reason this is a slot and not
    // an `icon="mdi-..."` prop: the kit resolves nothing and depends on no icon library.
    const w = mount(Button, {
      props: { label: 'Save' },
      slots: { icon: IconComponent },
    })
    expect(w.find('.lib-icon').exists()).toBe(true)
    w.unmount()
  })

  it('puts the icon in the icon span and never inside the label', () => {
    const w = mount(Button, { props: { label: 'Save' }, slots: { icon: IconComponent } })
    const icon = w.get('.lib-icon').element
    expect(icon.closest('.aether-button__icon')).not.toBeNull()
    // The label is a separate span; an icon swallowed into it would be read out as part of the name.
    expect(w.get('.aether-button__icon').element.contains(icon)).toBe(true)
    w.unmount()
  })

  it('leaves the svg reachable by a DESCENDANT selector, not only as a direct child', () => {
    /* The regression this pins: `.aether-button__icon > svg` matched the gallery's bare <svg> and
     * nothing else, so a wrapped icon kept the library's own size. jsdom applies no stylesheet, so
     * this asserts the STRUCTURE the corrected selector depends on: the svg is a grandchild. */
    const w = mount(Button, { props: { label: 'Save' }, slots: { icon: IconComponent } })
    const span = w.get('.aether-button__icon').element
    expect(span.querySelector(':scope > svg')).toBeNull()
    expect(span.querySelector('svg')).not.toBeNull()
    w.unmount()
  })

  it('marks the icon aria-hidden so the label alone is the accessible name', () => {
    const w = mount(Button, { props: { label: 'Save' }, slots: { icon: IconComponent } })
    expect(w.get('.aether-button__icon').attributes('aria-hidden')).toBe('true')
    w.unmount()
  })
})

describe('Button: the layout hook is a class, not a prop', () => {
  it('merges a caller class onto the button alongside its own', () => {
    /* This is the answer to "a Button cannot be made to fill a flex row". `.aether-button` declares no
     * flex at all, and Vue falls attributes through to the single root element, so a host writes
     * `<Button class="fam-btn" />` with `.fam-btn { flex: 1 1 auto }` and it composes. No `grow` prop
     * is needed, and adding one would be API for something CSS already expresses. */
    const w = mount(Button, { props: { label: 'Apply' }, attrs: { class: 'fam-btn' } })
    expect(w.classes()).toContain('aether-button')
    expect(w.classes()).toContain('fam-btn')
    w.unmount()
  })

  it('passes style through too', () => {
    const w = mount(Button, { props: { label: 'Apply' }, attrs: { style: 'flex: 1 1 auto' } })
    expect(w.attributes('style')).toContain('flex')
    w.unmount()
  })
})

describe('Button count', () => {
  /* A chip in a row that counts what it selects or opens: the count before its words, read first in the name. */
  it('draws the count before the label, and names the button by both', () => {
    const w = mountButton({ label: 'warnings', count: 3 })
    const count = w.get('.aether-button__count')
    expect(count.text()).toBe('3')
    // two boxes with a space between them in the text; the gap drawn between them is the sheet's (Button.height.browser.test.ts)
    expect(w.element.textContent).toBe('3 warnings')
    expect(w.attributes('aria-label')).toBe('3 warnings')
    expect(w.classes()).toContain('aether-button--count')
    // the count is the first thing drawn, ahead of the words
    expect(w.element.firstElementChild).toBe(count.element)
  })

  it('draws a zero', () => {
    const w = mountButton({ label: 'failed', count: 0 })
    expect(w.get('.aether-button__count').text()).toBe('0')
    expect(w.attributes('aria-label')).toBe('0 failed')
  })

  it('draws nothing and sets no name of its own without a count', () => {
    const w = mountButton({ label: 'Show the list' })
    expect(w.find('.aether-button__count').exists()).toBe(false)
    expect(w.classes()).not.toContain('aether-button--count')
    expect(w.attributes('aria-label')).toBeUndefined()
  })

  it('leads the name of an icon-only button and of rich content too', () => {
    const icon = mountButton({ label: 'notes', count: 12, labelHidden: true }, { icon: '<svg></svg>' })
    expect(icon.attributes('aria-label')).toBe('12 notes')
    expect(icon.get('.aether-button__count').text()).toBe('12')
    const rich = mountButton({ label: 'notes', count: 12 }, { default: '<em>notes</em>' })
    expect(rich.attributes('aria-label')).toBe('12 notes')
    expect(rich.find('em').exists()).toBe(true)
    expect(rich.element.textContent).toBe('12 notes')
  })

  it('puts no space in the text of a button without a count', () => {
    expect(mountButton({ label: 'Fit' }).element.textContent).toBe('Fit')
  })

  it('is a chip in each tone, on, and disabled, and a disabled chip emits nothing', async () => {
    for (const tone of [undefined, 'warning', 'danger'] as const) {
      const w = mountButton({ label: 'notes', count: 4, tone, on: true, disabled: true })
      expect(w.classes()).toContain('aether-button--on')
      if (tone) expect(w.classes()).toContain(`aether-button--${tone}`)
      expect(w.attributes('disabled')).toBeDefined()
      await w.trigger('click')
      expect(w.emitted('click')).toBeUndefined()
    }
  })
})

describe('Button #trailing', () => {
  /* Added for a menu trigger that needs a caret after its label. The slot is decorative by
   * contract, and these pin that contract rather than the markup: what must not happen is a
   * trailing glyph leaking into the button's accessible name. */
  const T = '<svg data-t viewBox="0 0 16 16"><path d="M4 6 8 10 12 6" /></svg>'

  it('renders after the label, and only when supplied', () => {
    const bare = mount(Button, { props: { label: 'Sort' } })
    expect(bare.find('.aether-button__trailing').exists()).toBe(false)
    expect(bare.classes()).not.toContain('aether-button--trailing')
    bare.unmount()

    const w = mount(Button, { props: { label: 'Sort' }, slots: { trailing: T } })
    expect(w.find('.aether-button__trailing').exists()).toBe(true)
    expect(w.classes()).toContain('aether-button--trailing')
    // order matters: the affordance follows the word it belongs to
    const kids = [...w.element.children].map((e) => e.className)
    expect(kids[kids.length - 1]).toBe('aether-button__trailing')
    w.unmount()
  })

  it('draws a word in the slot at 4.5:1 or more on the light ground, as text needs', () => {
    /* The slot can hold a word ("Results"), not only a caret, so it is text and needs 4.5:1. Measured
     * from the shipped stylesheet: the button's ink at the slot's opacity over the button's ground. */
    const el = document.createElement('style')
    el.textContent = readFileSync(resolve(__dirname, '../../../styles/ui-kit.css'), 'utf8')
    document.head.append(el)
    const sheet = el.sheet!
    const button = declared(sheet, '.aether-button')
    const root = declared(sheet, ':root')
    const hex = (v: string) => {
      const name = /^var\((--[a-z0-9-]+)\)$/.exec(v.trim())?.[1]
      return (name ? root[name]! : v).trim()
    }
    const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
    const lum = (c: number[]) =>
      c.map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i]!, 0)
    const ink = rgb(hex(button.color!))
    const ground = rgb(hex(button.background!))
    const opacity = Number(declared(sheet, '.aether-button__trailing').opacity || '1')
    const seen = ink.map((v, i) => v * opacity + ground[i]! * (1 - opacity))
    const [hi, lo] = [lum(seen), lum(ground)].sort((a, b) => b - a)
    expect((hi! + 0.05) / (lo! + 0.05)).toBeGreaterThanOrEqual(4.5)
    el.remove()
  })

  it('is aria-hidden, so it cannot enter the accessible name', () => {
    /* THE point of the test. A caret that reaches the name turns "Open" into "Open ▾" for a
     * screen reader, and worse, a slot could quietly become the label. */
    const w = mount(Button, { props: { label: 'File' }, slots: { trailing: T } })
    expect(w.find('.aether-button__trailing').attributes('aria-hidden')).toBe('true')
    expect(w.text()).toBe('File')
    w.unmount()
  })

  it('composes with #icon; leading and trailing are independent', () => {
    const w = mount(Button, {
      props: { label: 'File' },
      slots: { icon: '<svg data-i />', trailing: T },
    })
    expect(w.classes()).toContain('aether-button--icon')
    expect(w.classes()).toContain('aether-button--trailing')
    const kids = [...w.element.children].map((e) => e.className)
    expect(kids[0]).toBe('aether-button__icon')
    expect(kids[kids.length - 1]).toBe('aether-button__trailing')
    w.unmount()
  })

  it('does not make a trailing-only button icon-only', () => {
    /* `labelHidden` is honoured only alongside #icon. A trailing slot must not satisfy it, or a
     * caret-only button would render with no visible label and no icon either. */
    const w = mount(Button, { props: { label: 'Sort', labelHidden: true }, slots: { trailing: T } })
    expect(w.classes()).not.toContain('aether-button--icon-only')
    expect(w.text()).toBe('Sort')
    expect(w.attributes('aria-label')).toBeUndefined()
    w.unmount()
  })
})
