import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import Player from '../Player.vue'
import { declared, stylesOf } from '../../../__tests__/sfcRules'

/* Player had no wrapper tests, and `package-contract.test.ts` said so only in a comment: "which
 * is most of Player's surface". Its CORE is tested (the scrub bargain, cycleSpeed, isAtEnd); this
 * covers the part the core cannot see: what the bar renders in each phase, and which events reach
 * the host.
 *
 * It floats over a live 3-D canvas in both consuming apps, so "reports rather than decides" is
 * the whole contract; it never advances its own clock. */

const base = { current: 5, duration: 20, playing: false }

describe('Player play phase', () => {
  it('scrubs over the real duration, and the slider is named', () => {
    const w = mount(Player, { props: base })
    const r = w.find('input[type="range"]')
    expect(r.attributes('aria-label')).toBe('Scrub')
    expect(r.attributes('max')).toBe('20')
    expect((r.element as HTMLInputElement).value).toBe('5')
    w.unmount()
  })

  it('seeks with a number, not an event', () => {
    /* The host gets a time, so it never has to reach into the DOM to find one. */
    const w = mount(Player, { props: base })
    const r = w.find('input[type="range"]')
    ;(r.element as HTMLInputElement).value = '12'
    r.trigger('input')
    expect(w.emitted('seek')![0]).toEqual([12])
    w.unmount()
  })

  it('never moves on its own; the model decides', () => {
    /* It renders `current`; it does not own it. A bar that advanced itself would fight a host
     * resampling a precomputed trajectory, which is exactly what both consumers do. */
    const w = mount(Player, { props: base })
    w.find('input[type="range"]').trigger('input')
    expect((w.find('input[type="range"]').element as HTMLInputElement).value).toBe('5')
    w.unmount()
  })

  it('brackets a drag with scrub-start / scrub-end', () => {
    /* The bargain the core exports so every playback host makes it identically: a host pauses on
     * scrub-start and restores on scrub-end. Without the pair, dragging fights the clock. */
    const w = mount(Player, { props: { ...base, playing: true } })
    w.find('input[type="range"]').trigger('pointerdown')
    expect(w.emitted('scrub-start')).toBeTruthy()
    w.unmount()
  })

  it('shows elapsed against total, through the caller\'s format', () => {
    const w = mount(Player, { props: { ...base, format: (t: number) => `${t.toFixed(1)}s` } })
    expect(w.find('.at-time').text()).toBe('5.0s / 20.0s')
    w.unmount()
  })
})

describe('Player speed, in both modes', () => {
  /* `speedMode` is the axis the two real consumers differ on: one cycles a single button, the
   * other lays the ladder out; this is why it is a prop and not two components. */
  const speeds = [0.5, 1, 2]

  it('cycle mode is one button carrying the current speed', () => {
    const w = mount(Player, { props: { ...base, speed: 2, speeds, speedMode: 'cycle' } })
    const b = w.find('.at-speed')
    expect(b.exists()).toBe(true)
    expect(b.text()).toBe('2×')
    expect(w.find('.at-speeds').exists()).toBe(false)
    b.trigger('click')
    expect(w.emitted('set-speed')).toBeTruthy()
    w.unmount()
  })

  it('presets mode is a named group of toggles that say which is on', () => {
    const w = mount(Player, { props: { ...base, speed: 1, speeds, speedMode: 'presets' } })
    const grp = w.find('.at-speeds')
    expect(grp.attributes('role')).toBe('group')
    expect(grp.attributes('aria-label')).toBe('Playback speed')
    const opts = w.findAll('.at-speed-opt')
    expect(opts.map((o) => o.attributes('aria-pressed'))).toEqual(['false', 'true', 'false'])
    opts[2]!.trigger('click')
    expect(w.emitted('set-speed')![0]).toEqual([2])
    w.unmount()
  })

  it('a host can relabel a speed without the kit knowing its vocabulary', () => {
    const w = mount(Player, {
      props: { ...base, speed: 0.5, speeds, speedMode: 'cycle', speedLabel: (s: number) => (s === 0.5 ? '½×' : `${s}×`) },
    })
    expect(w.find('.at-speed').text()).toBe('½×')
    w.unmount()
  })
})

describe('Player precompute phase', () => {
  it('replaces the bar with progress, and reports it as a percentage', () => {
    /* A different phase, not a disabled play bar: there is nothing to scrub yet. */
    const w = mount(Player, { props: { ...base, phase: 'precompute', precomputePct: 42 } })
    expect(w.find('input[type="range"]').exists()).toBe(false)
    expect(w.find('.at-progress-fill').attributes('style')).toContain('42%')
    expect(w.find('.at-time').text()).toBe('42%')
    w.unmount()
  })

  it('shows the time left after the percent, where the playing bar shows its time, and nothing without it', () => {
    const times = (props: Record<string, unknown>) => {
      const w = mount(Player, { props: { ...base, phase: 'precompute', precomputePct: 42, stoppable: true, ...props } })
      const read = [...w.element.children].map((e) => e.classList[0])
      const texts = w.findAll('.at-time').map((e) => e.text())
      w.unmount()
      return { read, texts }
    }
    const left = times({ timeLeft: 'about 2 min left' })
    expect(left.texts).toEqual(['42%', 'about 2 min left'])
    expect(left.read.slice(left.read.indexOf('at-progress'))).toEqual(['at-progress', 'at-time', 'at-time', 'at-btn'])
    expect(times({}).texts).toEqual(['42%'])
    // the time left belongs to the compute: a playing bar given one draws none
    const play = mount(Player, { props: { ...base, timeLeft: 'about 2 min left' } })
    expect(play.text()).not.toContain('about 2 min left')
    play.unmount()
  })

  it('offers Stop only when the host says the work is stoppable', () => {
    /* A consumer whose precompute cannot be cancelled passes `:stoppable="false"`: a button that
     * pretends otherwise is worse than no button. */
    const off = mount(Player, { props: { ...base, phase: 'precompute', stoppable: false } })
    expect(off.find('.at-stop').exists()).toBe(false)
    off.unmount()

    const on = mount(Player, { props: { ...base, phase: 'precompute', stoppable: true } })
    const b = on.find('.at-stop')
    expect(b.attributes('aria-label')).toBe('Stop')
    b.trigger('click')
    expect(on.emitted('stop')).toBeTruthy()
    on.unmount()
  })
})

describe('Player stepped', () => {
  const stepped = { current: 3, duration: 10, playing: false, stepped: true }
  const names = (w: ReturnType<typeof mount>) => w.findAll('button').map((b) => b.attributes('aria-label'))

  it('draws Previous and Next around play, a seek line of whole steps from 1, and the count', () => {
    const w = mount(Player, { props: stepped })
    expect(names(w).slice(0, 3)).toEqual(['Previous step', 'Play', 'Next step'])
    const r = w.get('input[type="range"]')
    expect([r.attributes('min'), r.attributes('max'), r.attributes('step')]).toEqual(['1', '10', '1'])
    expect(w.get('.at-time').text()).toBe('3 of 10')
    w.unmount()
    // the other arm: a timeline draws no step buttons, starts at 0 and reads its times
    const t = mount(Player, { props: base })
    expect([t.find('.at-prev').exists(), t.find('.at-next').exists(), t.get('input').attributes('min')]).toEqual([false, false, '0'])
    expect(t.get('.at-time').text()).toBe('5.00 s / 20.00 s')
    t.unmount()
  })

  it('asks for the step beside the one shown, and disables each button at its end', async () => {
    const w = mount(Player, { props: stepped })
    await w.get('.at-next').trigger('click')
    await w.get('.at-prev').trigger('click')
    expect(w.emitted('seek')).toEqual([[4], [2]])
    await w.setProps({ current: 1 })
    expect([w.get('.at-prev').attributes('disabled'), w.get('.at-next').attributes('disabled')]).toEqual(['', undefined])
    await w.setProps({ current: 10 })
    expect([w.get('.at-prev').attributes('disabled'), w.get('.at-next').attributes('disabled')]).toEqual([undefined, ''])
    // at the last step play is replay, and it goes back to step 1, not to 0
    expect(w.get('.at-play').attributes('aria-label')).toBe('Replay')
    await w.get('.at-play').trigger('click')
    expect(w.emitted('seek')!.at(-1)).toEqual([1])
    w.unmount()
  })

  it('gives the focus to the seek line when a press leaves its own button disabled, and leaves it where it is otherwise', async () => {
    const w = mount(Player, {
      attachTo: document.body,
      props: { ...stepped, current: 8, 'onSeek': (t: number) => void w.setProps({ current: t }) },
    })
    const next = w.get('.at-next').element as HTMLButtonElement
    next.focus()
    await w.get('.at-next').trigger('click')
    await nextTick()
    expect([w.props('current'), document.activeElement]).toEqual([9, next])
    await w.get('.at-next').trigger('click')
    await nextTick()
    expect([w.props('current'), next.disabled, document.activeElement]).toEqual([10, true, w.get('input').element])
    w.unmount()
  })

  it('reads the count in the caller’s words', () => {
    const w = mount(Player, { props: { ...stepped, countLabel: (n: number, total: number) => `Load step ${n} of ${total}` } })
    expect(w.get('.at-time').text()).toBe('Load step 3 of 10')
    w.unmount()
  })
})

describe('Player before the compute', () => {
  const estimate = { ...base, phase: 'estimate' as const, computeLabel: 'Motion', estimate: 'about 6 min' }

  it('draws what will run, how long it will take, Cancel and Start, and no seek line', async () => {
    const w = mount(Player, { props: estimate })
    expect(w.classes()).toContain('aether-player--estimate')
    expect([w.get('.at-title').text(), w.get('.at-estimate').text()]).toEqual(['Motion', 'about 6 min'])
    expect(w.findAll('button').map((b) => b.text())).toEqual(['Cancel', '▶Start'])
    expect(w.find('input[type="range"]').exists()).toBe(false)
    await w.findAll('button')[1]!.trigger('click')
    await w.findAll('button')[0]!.trigger('click')
    expect([w.emitted('start'), w.emitted('stop')]).toEqual([[[]], [[]]])
    w.unmount()
    // the other arm: the play phase draws neither the card nor its buttons
    const p = mount(Player, { props: { ...estimate, phase: 'play' } })
    expect([p.classes('aether-player--estimate'), p.find('.at-title').exists(), p.find('.at-actions').exists()]).toEqual([false, false, false])
    p.unmount()
  })

  it('draws Cancel only when the work is stoppable, and both buttons in the caller’s words', () => {
    const w = mount(Player, { props: { ...estimate, stoppable: false, labels: { start: 'Run' } } })
    expect(w.findAll('button').map((b) => b.text())).toEqual(['▶Run'])
    w.unmount()
    const c = mount(Player, { props: { ...estimate, labels: { cancel: 'Not now' } } })
    expect(c.findAll('button').map((b) => b.text())).toEqual(['Not now', '▶Start'])
    c.unmount()
  })

  it('is a card on the bar’s ground, with the surface corner and the page’s face', () => {
    const sheet = stylesOf('controls/vue/Player.vue')
    const card = declared(sheet, '.aether-player--estimate')
    expect(card).toMatchObject({ display: 'grid', 'border-radius': 'var(--aether-radius-surface)' })
    // the face is the bar's, and the bar names none, so both are in the page's face; the read-outs name mono
    expect([card['font-family'], declared(sheet, '.aether-player')['font-family']]).toEqual([undefined, undefined])
    expect(declared(sheet, '.at-time')['font-family']).toBe('var(--aether-font-mono)')
  })
})

describe('Player live', () => {
  const first = (w: ReturnType<typeof mount>) => w.element.firstElementChild as HTMLElement

  it('draws a live mark before its first button, the dot and the word, as a bare live Badge', () => {
    const w = mount(Player, { props: { ...base, live: true } })
    const mark = first(w)
    expect([...mark.classList]).toEqual(expect.arrayContaining(['aether-badge', 'aether-badge--live', 'aether-badge--bare', 'at-live']))
    expect([mark.textContent, mark.querySelectorAll('.aether-badge__live').length]).toEqual(['Live', 1])
    expect(mark.nextElementSibling?.classList.contains('at-play')).toBe(true)
    w.unmount()
    // stepped, the mark stands before Previous
    const s = mount(Player, { props: { current: 3, duration: 10, playing: true, stepped: true, live: true } })
    expect(first(s).nextElementSibling?.classList.contains('at-prev')).toBe(true)
    s.unmount()
  })

  it('says the caller’s word', () => {
    const w = mount(Player, { props: { ...base, live: true, labels: { live: 'En directo' } } })
    expect(w.get('.at-live').text()).toBe('En directo')
    w.unmount()
  })

  it('draws no mark without live, nor before the compute or while it builds', () => {
    for (const props of [base, { ...base, live: false }, { ...base, live: true, phase: 'precompute' as const }, { ...base, live: true, phase: 'estimate' as const }]) {
      const w = mount(Player, { props })
      expect([w.find('.at-live').exists(), w.find('.aether-badge').exists()], JSON.stringify(props)).toEqual([false, false])
      w.unmount()
    }
  })
})

describe('Player in its holder', () => {
  it('draws its padding and border inside the width it is given, so a host of content-box boxes is not overrun', () => {
    /* width: 100% with content-box ran 22px past the holder: 20px of padding and a 1px border each side. */
    const root = declared(stylesOf('controls/vue/Player.vue'), '.aether-player')
    expect(root['width']).toBe('100%')
    expect(root['box-sizing']).toBe('border-box')
  })
})
